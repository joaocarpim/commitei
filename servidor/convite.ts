import { CODIGO_CONVITE, TRINTA_DIAS, redis, temRedis } from './comum';

// POST /api/convite (corpo: "versus" ou "time") → cria um convite e devolve o código.
// GET  /api/convite?c=codigo → tipo do convite e os números de quem já entrou.
// Os números ficam no Redis por 30 dias. Nenhum token, nome de repositório privado ou mensagem de commit é guardado.
const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' };
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: cors });

function novoCodigo(): string {
  const letras = 'abcdefghijkmnpqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map((b) => letras[b % letras.length]).join('');
}

export async function POST(req: Request): Promise<Response> {
  if (!temRedis) return resposta({ erro: 'Convites precisam do Redis ligado no servidor.' }, 503);
  const tipo = (await req.text()).trim();
  if (tipo !== 'versus' && tipo !== 'time') return resposta({ erro: 'Tipo inválido.' }, 400);
  const codigo = novoCodigo();
  const r = await redis([['SET', `convite:${codigo}`, JSON.stringify({ tipo, criado: Date.now() }), 'EX', TRINTA_DIAS, 'NX']]);
  if (!r || r[0] !== 'OK') return resposta({ erro: 'Não consegui criar o convite. Tente de novo.' }, 503);
  return resposta({ codigo, tipo });
}

export async function GET(req: Request): Promise<Response> {
  if (!temRedis) return resposta({ erro: 'Convites precisam do Redis ligado no servidor.' }, 503);
  const codigo = new URL(req.url).searchParams.get('c') || '';
  if (!CODIGO_CONVITE.test(codigo)) return resposta({ erro: 'Convite inválido.' }, 400);
  const r = await redis<string | string[] | null>([['GET', `convite:${codigo}`], ['HVALS', `convite:${codigo}:membros`]]);
  if (!r || !r[0]) return resposta({ erro: 'Esse convite não existe ou já expirou.' }, 404);
  const { tipo } = JSON.parse(r[0] as string) as { tipo: string };
  const membros = ((r[1] as string[] | null) || []).map((m) => JSON.parse(m));
  return resposta({ codigo, tipo, membros });
}
