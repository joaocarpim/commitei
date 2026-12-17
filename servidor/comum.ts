import { calcular } from '../src/core/stats';
import { ClienteGithub, ErroGithub, usuarioValido, type Perfil } from '../src/dados/github';
import type { Comunidade, Stats } from '../src/core/tipos';

// Peças compartilhadas pelas funções da Vercel.

export interface Carregado { stats: Stats; perfil: Perfil; foto: string | null }

export const SITE = process.env.COMMITEI_SITE_URL || 'https://joaocarpim.github.io/commitei/';

export function anoPadrao(): number {
  const hoje = new Date();
  return hoje.getUTCMonth() === 0 ? hoje.getUTCFullYear() - 1 : hoje.getUTCFullYear();
}

export function lerAno(url: URL): number {
  const ano = Number(url.searchParams.get('ano'));
  return Number.isInteger(ano) && ano >= 2008 && ano <= anoPadrao() + 1 ? ano : anoPadrao();
}

export function lerUsuario(url: URL, nome = 'u'): string | null {
  return usuarioValido(url.searchParams.get(nome) || '');
}

export function json(corpo: unknown, status = 200, cacheSeg = 21600): Response {
  return new Response(JSON.stringify(corpo), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'cache-control': status === 200 ? `public, s-maxage=${cacheSeg}, stale-while-revalidate=86400` : 'no-store',
    },
  });
}

// ---------- Redis (Upstash), opcional ----------
const REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || '';
const REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || '';
export const temRedis = Boolean(REDIS_URL && REDIS_TOKEN);

export async function redis<T = unknown>(comandos: (string | number)[][]): Promise<T[] | null> {
  if (!temRedis) return null;
  try {
    const r = await fetch(`${REDIS_URL}/pipeline`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${REDIS_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify(comandos.map((c) => c.map(String))),
    });
    if (!r.ok) return null;
    const dados = (await r.json()) as { result: T }[];
    return dados.map((d) => d.result);
  } catch {
    return null;
  }
}

// ---------- GitHub com token do servidor ----------
const memoria = new Map<string, { quando: number; valor: Carregado }>();
const SEIS_HORAS = 6 * 3600 * 1000;

function cliente(): ClienteGithub {
  const token = process.env.GITHUB_TOKEN;
  const buscar: typeof fetch = (entrada, init = {}) => {
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    headers.set('User-Agent', 'commitei');
    return fetch(entrada, { ...init, headers });
  };
  return new ClienteGithub(buscar);
}

async function fotoBase64(url: string): Promise<string | null> {
  try {
    const r = await fetch(`${url}${url.includes('?') ? '&' : '?'}s=320`);
    if (!r.ok) return null;
    const tipo = (r.headers.get('content-type') || 'image/png').split(';')[0];
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(tipo)) return null;
    const bytes = Buffer.from(await r.arrayBuffer());
    return `data:${tipo};base64,${bytes.toString('base64')}`;
  } catch {
    return null;
  }
}

export async function obterPerfil(usuario: string, ano: number): Promise<Carregado> {
  const chave = `perfil:${usuario.toLowerCase()}:${ano}`;
  const local = memoria.get(chave);
  if (local && Date.now() - local.quando < SEIS_HORAS) return local.valor;
  const salvo = await redis<string | null>([['GET', chave]]);
  if (salvo?.[0]) {
    const valor = JSON.parse(salvo[0]) as Carregado;
    memoria.set(chave, { quando: Date.now(), valor });
    return valor;
  }
  const c = cliente();
  const { perfil, repos } = await c.perfil(usuario);
  const [commits, foto] = await Promise.all([c.commits(perfil.usuario, ano), fotoBase64(perfil.avatar)]);
  if (commits.length) await c.linguagens(commits, repos);
  const stats = calcular(commits, { ano, nome: perfil.nome.split(/\s+/)[0], usuario: perfil.usuario, fonte: 'github', estrelas: perfil.estrelas });
  const valor: Carregado = { stats, perfil, foto };
  memoria.set(chave, { quando: Date.now(), valor });
  await redis([['SET', chave, JSON.stringify(valor), 'EX', 21600]]);
  return valor;
}

// ---------- Comunidade: percentual de perfis abaixo em cada métrica ----------
const METRICAS: [keyof Omit<Comunidade, 'amostra'>, (s: Stats) => number][] = [
  ['total', (s) => s.total], ['dias', (s) => s.dias], ['sequencia', (s) => s.sequencia.dias], ['madrugada', (s) => s.madrugadaPct],
];

export async function comunidade(s: Stats): Promise<Comunidade | null> {
  if (!temRedis || !s.total || !s.usuario) return null;
  const membro = s.usuario.toLowerCase();
  const comandos: (string | number)[][] = [];
  for (const [nome, valor] of METRICAS) {
    const chave = `comunidade:${s.ano}:${nome}`;
    comandos.push(['ZADD', chave, valor(s), membro], ['ZCOUNT', chave, '-inf', `(${valor(s)}`], ['ZCARD', chave]);
    comandos.push(['EXPIRE', chave, 400 * 24 * 3600]);
  }
  const r = await redis<number>(comandos);
  if (!r) return null;
  const saida: Comunidade = { amostra: Number(r[2]), total: 0, dias: 0, sequencia: 0, madrugada: 0 };
  METRICAS.forEach(([nome], i) => {
    const abaixo = Number(r[i * 4 + 1]);
    const total = Number(r[i * 4 + 2]);
    saida[nome] = total > 1 ? Math.round((abaixo / (total - 1)) * 100) : 0;
  });
  return saida;
}

export function erroGithub(e: unknown): Response {
  if (e instanceof ErroGithub) return json({ erro: e.message, tipo: e.tipo }, e.tipo === 'nao-encontrado' ? 404 : 503);
  return json({ erro: 'Falha ao falar com o GitHub.' }, 500);
}

// ---------- Login: dois apps ----------
// Padrão: GitHub App só leitura (GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET), tokens "ghu_".
// Modo amplo, opcional: OAuth App com escopo repo (GITHUB_OAUTH_CLIENT_ID / GITHUB_OAUTH_CLIENT_SECRET),
// tokens "gho_". Serve para quem precisa de repositórios de uma organização que ainda não instalou o app.
export type Modo = 'app' | 'amplo';

export function credenciais(modo: Modo): { id: string; segredo: string } | null {
  const id = modo === 'amplo' ? process.env.GITHUB_OAUTH_CLIENT_ID : process.env.GITHUB_CLIENT_ID;
  const segredo = modo === 'amplo' ? process.env.GITHUB_OAUTH_CLIENT_SECRET : process.env.GITHUB_CLIENT_SECRET;
  return id && segredo ? { id, segredo } : null;
}

async function apagarAutorizacao(c: { id: string; segredo: string }, token: string): Promise<number> {
  // /grant desfaz a autorização inteira (todos os tokens da pessoa para aquele app): no próximo
  // login o GitHub pede para autorizar de novo. É mais forte do que invalidar só este token.
  const r = await fetch(`https://api.github.com/applications/${c.id}/grant`, {
    method: 'DELETE',
    headers: {
      accept: 'application/vnd.github+json',
      authorization: `Basic ${btoa(`${c.id}:${c.segredo}`)}`,
      'content-type': 'application/json',
      'user-agent': 'commitei',
    },
    body: JSON.stringify({ access_token: token }),
  });
  return r.status;
}

// ---------- Login: desfazer a autorização de uma pessoa ----------
export async function revogar(token: string): Promise<boolean> {
  if (!/^[\w-]{20,255}$/.test(token)) return false;
  // O prefixo diz de qual app é o token; sem prefixo conhecido, tenta os dois.
  const ordem: Modo[] = token.startsWith('gho_') ? ['amplo'] : token.startsWith('ghu_') ? ['app'] : ['app', 'amplo'];
  try {
    for (const modo of ordem) {
      const c = credenciais(modo);
      if (!c) continue;
      const status = await apagarAutorizacao(c, token);
      // 204: desfeito. 404 só conta como seguro quando o app é com certeza o dono do token.
      if (status === 204 || (status === 404 && ordem.length === 1)) return true;
    }
    return false;
  } catch {
    return false;
  }
}

export const CODIGO_CONVITE = /^[a-z0-9]{10}$/;
export const TRINTA_DIAS = 30 * 24 * 3600;

// ---------- Limite de uso por endereço (contra abuso do plano grátis) ----------
// Conta pedidos por IP numa janela. Sem Redis, não limita. Guarda só um hash do IP, por pouco tempo.
export async function limitar(req: Request, nome: string, maximo: number, janelaSeg: number): Promise<boolean> {
  if (!temRedis) return true;
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'desconhecido';
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`commitei:${ip}`));
  const id = [...new Uint8Array(d)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
  const chave = `limite:${nome}:${id}`;
  const r = await redis<number>([['INCR', chave], ['EXPIRE', chave, janelaSeg, 'NX']]);
  return !r || Number(r[0]) <= maximo;
}
