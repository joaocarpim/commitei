import type { Stats } from '../src/core/tipos';
import { CODIGO_CONVITE, TRINTA_DIAS, redis, revogar, temRedis } from './comum';

// POST /api/publicar (corpo JSON em text/plain: { c, token, stats, perfil }).
// Confere no GitHub que o token é mesmo da pessoa dos números, guarda os números no convite
// e invalida o token na hora. O token nunca é gravado.
const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' };
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: cors });
const LIMITE = { versus: 2, time: 5 } as const;

interface Pedido { c?: string; token?: string; stats?: Stats; perfil?: { usuario?: string; nome?: string; avatar?: string; estrelas?: number | null } }

export async function POST(req: Request): Promise<Response> {
  const bruto = await req.text();
  let p: Pedido;
  try { p = JSON.parse(bruto) as Pedido; } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
  const token = typeof p.token === 'string' ? p.token : '';
  // Aconteça o que acontecer daqui para frente, o token é invalidado no fim.
  const terminar = async (corpo: Record<string, unknown>, status = 200) => resposta({ ...corpo, revogado: await revogar(token) }, status);
  if (bruto.length > 400_000) return terminar({ erro: 'Dados grandes demais.' }, 413);
  if (!temRedis) return terminar({ erro: 'Convites precisam do Redis ligado no servidor.' }, 503);
  if (!p.c || !CODIGO_CONVITE.test(p.c) || !p.stats || !p.perfil?.usuario) return terminar({ erro: 'Pedido inválido.' }, 400);

  let login = '';
  try {
    const r = await fetch('https://api.github.com/user', { headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'user-agent': 'commitei' } });
    if (r.ok) login = ((await r.json()) as { login?: string }).login || '';
  } catch { /* segue sem login */ }
  const dono = login.toLowerCase();
  if (!dono || dono !== String(p.stats.usuario).toLowerCase() || dono !== p.perfil.usuario.toLowerCase()) {
    return terminar({ erro: 'Não consegui confirmar que esses números são seus.' }, 403);
  }

  const chave = `convite:${p.c}`;
  const atual = await redis<string | number | null>([['GET', chave], ['HEXISTS', `${chave}:membros`, dono], ['HLEN', `${chave}:membros`]]);
  if (!atual || !atual[0]) return terminar({ erro: 'Esse convite não existe ou já expirou.' }, 404);
  const { tipo } = JSON.parse(String(atual[0])) as { tipo: 'versus' | 'time' };
  if (!Number(atual[1]) && Number(atual[2]) >= LIMITE[tipo]) return terminar({ erro: tipo === 'versus' ? 'Esse duelo já tem duas pessoas.' : 'Esse squad já está cheio.' }, 409);

  // Só os números: sem mensagens de commit, e repositórios privados já chegam como "privado-N".
  const stats: Stats = { ...p.stats, desesperadas: [], palavras: [], usuario: login };
  const perfil = { usuario: login, nome: String(p.perfil.nome || login).slice(0, 80), avatar: `https://avatars.githubusercontent.com/${login}`, estrelas: typeof p.perfil.estrelas === 'number' ? p.perfil.estrelas : null };
  const ttl = await redis<number>([['TTL', chave]]);
  const resto = Math.max(60, Number(ttl?.[0]) || TRINTA_DIAS);
  await redis([['HSET', `${chave}:membros`, dono, JSON.stringify({ stats, perfil, quando: Date.now() })], ['EXPIRE', `${chave}:membros`, resto]]);
  return terminar({ ok: true, tipo });
}
