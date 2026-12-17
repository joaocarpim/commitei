import { CODIGO_CONVITE, TRINTA_DIAS, limitar, redis, temRedis } from './comum';

// POST /api/convite, corpo "versus" ou "time" → cria um convite. Devolve o código e uma chave de dono.
// POST /api/convite, corpo JSON { acao: "remover" | "fechar", c, chave, usuario? } → só quem tem a chave.
// GET  /api/convite?c=codigo → tipo do convite e os números de quem já entrou.
// Os números ficam no Redis por 30 dias. Nenhum token, nome de repositório privado ou mensagem de commit é guardado.
// A chave de dono é guardada só como hash.
const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' };
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: cors });

function aleatorio(tamanho: number): string {
  const letras = 'abcdefghijkmnpqrstuvwxyz23456789';
  return [...crypto.getRandomValues(new Uint8Array(tamanho))].map((b) => letras[b % letras.length]).join('');
}

async function hash(texto: string): Promise<string> {
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export async function POST(req: Request): Promise<Response> {
  if (!temRedis) return resposta({ erro: 'Convites precisam do Redis ligado no servidor.' }, 503);
  const corpo = (await req.text()).trim();

  if (corpo === 'versus' || corpo === 'time') {
    if (!(await limitar(req, 'convite', 10, 3600))) return resposta({ erro: 'Você criou muitos convites em pouco tempo. Tente de novo daqui a uma hora.' }, 429);
    const codigo = aleatorio(10);
    const chave = aleatorio(32);
    const dados = { tipo: corpo, criado: Date.now(), dono: await hash(chave) };
    const r = await redis([['SET', `convite:${codigo}`, JSON.stringify(dados), 'EX', TRINTA_DIAS, 'NX']]);
    if (!r || r[0] !== 'OK') return resposta({ erro: 'Não consegui criar o convite. Tente de novo.' }, 503);
    return resposta({ codigo, tipo: corpo, chave });
  }

  let p: { acao?: string; c?: string; chave?: string; usuario?: string };
  try { p = JSON.parse(corpo); } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
  if (!p.c || !CODIGO_CONVITE.test(p.c) || typeof p.chave !== 'string') return resposta({ erro: 'Pedido inválido.' }, 400);
  const atual = await redis<string | null>([['GET', `convite:${p.c}`]]);
  if (!atual || !atual[0]) return resposta({ erro: 'Esse convite não existe ou já expirou.' }, 404);
  const { dono } = JSON.parse(atual[0]) as { dono?: string };
  if (!dono || !iguais(dono, await hash(p.chave))) return resposta({ erro: 'Só quem criou o convite pode fazer isso.' }, 403);

  if (p.acao === 'fechar') {
    await redis([['DEL', `convite:${p.c}`, `convite:${p.c}:membros`]]);
    return resposta({ ok: true });
  }
  if (p.acao === 'remover' && typeof p.usuario === 'string' && /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(p.usuario)) {
    // Remove a pessoa com login e a versão do computador com o mesmo nome, se houver.
    await redis([['HDEL', `convite:${p.c}:membros`, p.usuario.toLowerCase(), `local:${p.usuario.toLowerCase()}`]]);
    return resposta({ ok: true });
  }
  return resposta({ erro: 'Pedido inválido.' }, 400);
}

export async function GET(req: Request): Promise<Response> {
  if (!temRedis) return resposta({ erro: 'Convites precisam do Redis ligado no servidor.' }, 503);
  const codigo = new URL(req.url).searchParams.get('c') || '';
  if (!CODIGO_CONVITE.test(codigo)) return resposta({ erro: 'Convite inválido.' }, 400);
  const r = await redis<string | string[] | null>([['GET', `convite:${codigo}`], ['HVALS', `convite:${codigo}:membros`]]);
  if (!r || !r[0]) return resposta({ erro: 'Esse convite não existe ou foi fechado.' }, 404);
  const { tipo } = JSON.parse(r[0] as string) as { tipo: string };
  const membros = ((r[1] as string[] | null) || []).map((m) => JSON.parse(m));
  return resposta({ codigo, tipo, membros });
}
