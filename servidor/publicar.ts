import type { Commit, Stats } from '../src/core/tipos';
import { CODIGO_CONVITE, TRINTA_DIAS, limitar, redis, revogar, temRedis } from './comum';

// POST /api/publicar (corpo JSON em text/plain: { c, token, stats, perfil }).
// Confere no GitHub que o token é mesmo da pessoa dos números, guarda os números no convite
// e invalida o token na hora. O token nunca é gravado.
const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store', 'content-type': 'application/json; charset=utf-8' };
const resposta = (corpo: unknown, status = 200) => new Response(JSON.stringify(corpo), { status, headers: cors });
const LIMITE = { versus: 2, time: 5 } as const;

interface Pedido { c?: string; token?: string; local?: boolean; apelido?: string; stats?: Stats; commits?: Partial<Commit>[]; perfil?: { usuario?: string; nome?: string; avatar?: string; estrelas?: number | null } }

export async function POST(req: Request): Promise<Response> {
  const bruto = await req.text();
  let p: Pedido;
  try { p = JSON.parse(bruto) as Pedido; } catch { return resposta({ erro: 'Pedido inválido.' }, 400); }
  const token = typeof p.token === 'string' ? p.token : '';
  // Aconteça o que acontecer daqui para frente, o token é invalidado no fim.
  const terminar = async (corpo: Record<string, unknown>, status = 200) => resposta({ ...corpo, revogado: await revogar(token) }, status);
  if (bruto.length > 3_000_000) return terminar({ erro: 'Dados grandes demais.' }, 413);
  if (!temRedis) return terminar({ erro: 'Convites precisam do Redis ligado no servidor.' }, 503);
  if (!(await limitar(req, 'publicar', 30, 3600))) return terminar({ erro: 'Muitas tentativas em pouco tempo. Tente de novo daqui a uma hora.' }, 429);
  if (!p.c || !CODIGO_CONVITE.test(p.c) || !p.stats || !p.perfil?.usuario) return terminar({ erro: 'Pedido inválido.' }, 400);

  // Modo local: números vindos de um arquivo do computador da pessoa, sem login. Não dá para
  // confirmar de quem são, então entram marcados como "não verificado".
  if (p.local === true) {
    const apelido = String(p.apelido || '').trim();
    if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(apelido)) return terminar({ erro: 'Escolha um nome com letras, números ou hífen.' }, 400);
    p.perfil = { ...p.perfil, usuario: apelido, nome: apelido };
    p.stats = { ...p.stats, usuario: apelido };
  }

  let login = '';
  if (p.local === true) login = String(p.apelido).trim();
  else try {
    const r = await fetch('https://api.github.com/user', { headers: { accept: 'application/vnd.github+json', authorization: `Bearer ${token}`, 'user-agent': 'commitei' } });
    if (r.ok) login = ((await r.json()) as { login?: string }).login || '';
  } catch { /* segue sem login */ }
  const dono = login.toLowerCase();
  if (!p.local && (!dono || dono !== String(p.stats.usuario).toLowerCase() || dono !== String(p.perfil?.usuario).toLowerCase())) {
    return terminar({ erro: 'Não consegui confirmar que esses números são seus.' }, 403);
  }

  const chave = `convite:${p.c}`;
  const campo = p.local ? `local:${dono}` : dono;
  const atual = await redis<string | number | null>([['GET', chave], ['HEXISTS', `${chave}:membros`, campo], ['HLEN', `${chave}:membros`], ['HEXISTS', `${chave}:membros`, dono]]);
  if (!atual || !atual[0]) return terminar({ erro: 'Esse convite não existe ou já expirou.' }, 404);
  const { tipo } = JSON.parse(String(atual[0])) as { tipo: 'versus' | 'time' };
  if (p.local && Number(atual[3])) return terminar({ erro: `@${login} já está no convite com login. Use outro nome.` }, 409);
  if (!Number(atual[1]) && Number(atual[2]) >= LIMITE[tipo]) return terminar({ erro: tipo === 'versus' ? 'Esse duelo já tem duas pessoas.' : 'Esse squad já está cheio.' }, 409);

  // Só os números: sem mensagens de commit, e repositórios privados já chegam como "privado-N".
  const stats: Stats = { ...p.stats, desesperadas: [], palavras: [], usuario: login };
  const perfil = { usuario: login, nome: String(p.perfil.nome || login).slice(0, 80), avatar: `https://avatars.githubusercontent.com/${login}`, estrelas: p.local ? null : typeof p.perfil.estrelas === 'number' ? p.perfil.estrelas : null };
  // Commits leves, para comparar todo mundo até a mesma data: só data, hora, linhas, linguagens e repositório
  // (privados já como "privado-N"). Sem mensagem e sem hash.
  const RELOGIO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
  const commits = (Array.isArray(p.commits) ? p.commits : []).slice(0, 20_000).flatMap((c, i) => {
    if (typeof c?.relogio !== 'string' || !RELOGIO.test(c.relogio)) return [];
    const idiomas: Record<string, number> = {};
    for (const [k, v] of Object.entries(c.idiomas || {}).slice(0, 12)) if (typeof v === 'number' && k.length <= 40) idiomas[k] = v;
    const repo = typeof c.repo === 'string' && c.repo.length <= 140 ? c.repo : 'repo';
    return [{ hash: `p${i}`, relogio: c.relogio, data: c.relogio.slice(0, 10), hora: Number(c.relogio.slice(11, 13)), minuto: Number(c.relogio.slice(14, 16)), msg: '', add: Number(c.add) || 0, del: Number(c.del) || 0, idiomas, repo }];
  });
  // "Dados até": o dia de hoje no horário de Brasília.
  const ate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const ttl = await redis<number>([['TTL', chave]]);
  const resto = Math.max(60, Number(ttl?.[0]) || TRINTA_DIAS);
  await redis([['HSET', `${chave}:membros`, campo, JSON.stringify({ stats, perfil, commits, ate, quando: Date.now(), verificado: !p.local })], ['EXPIRE', `${chave}:membros`, resto], ...(p.local ? [] : [['HDEL', `${chave}:membros`, `local:${dono}`]])]);
  return terminar({ ok: true, tipo });
}
