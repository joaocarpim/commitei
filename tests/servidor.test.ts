// Testes das funções da Vercel: login, saída, convites, publicação e limite de uso.
// GitHub e Redis são simulados; cada teste carrega os módulos do zero com as variáveis certas.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

type Valor = string | number | Map<string, string>;

// Redis de mentira: só os comandos que o servidor usa, pela API de pipeline do Upstash.
function redisFalso() {
  const db = new Map<string, Valor>();
  const hash = (k: string) => {
    let h = db.get(k);
    if (!(h instanceof Map)) { h = new Map(); db.set(k, h); }
    return h;
  };
  const executar = ([c, k, ...a]: (string | number)[]): unknown => {
    const chave = String(k);
    switch (c) {
      case 'SET': if (a.includes('NX') && db.has(chave)) return null; db.set(chave, String(a[0])); return 'OK';
      case 'GET': { const v = db.get(chave); return typeof v === 'string' ? v : null; }
      case 'DEL': [chave, ...a.map(String)].forEach((x) => db.delete(x)); return 1;
      case 'INCR': { const n = Number(db.get(chave) || 0) + 1; db.set(chave, n); return n; }
      case 'EXPIRE': return 1;
      case 'TTL': return 1000;
      case 'HSET': hash(chave).set(String(a[0]), String(a[1])); return 1;
      case 'HDEL': a.forEach((x) => hash(chave).delete(String(x))); return 1;
      case 'HEXISTS': return hash(chave).has(String(a[0])) ? 1 : 0;
      case 'HLEN': return hash(chave).size;
      case 'HVALS': return [...hash(chave).values()];
      default: return null;
    }
  };
  return { db, hash, executar };
}

let redis: ReturnType<typeof redisFalso>;
let revogados: string[];
let usuarioDoToken: Record<string, string>;
let trocaDeCodigo: () => Response;

function ligarFetch() {
  vi.stubGlobal('fetch', vi.fn(async (url: string | URL, init: RequestInit = {}) => {
    const u = String(url);
    if (u.startsWith('https://redis.test/pipeline')) {
      const cmds = JSON.parse(String(init.body)) as (string | number)[][];
      return new Response(JSON.stringify(cmds.map((c) => ({ result: redis.executar(c) }))));
    }
    const app = /\/applications\/([^/]+)\/grant$/.exec(u)?.[1];
    if (app && init.method === 'DELETE') {
      const token = (JSON.parse(String(init.body)) as { access_token: string }).access_token;
      // Cada app só desfaz os próprios tokens: ghu_ é do GitHub App, gho_ do OAuth App.
      const dono = token.startsWith('gho_') ? 'Ov23oauth' : 'Iv23cliente';
      if (app !== dono) return new Response(null, { status: 404 });
      revogados.push(`${app}:${token}`);
      return new Response(null, { status: 204 });
    }
    if (u === 'https://api.github.com/user') {
      const token = String(new Headers(init.headers).get('authorization')).replace('Bearer ', '');
      const login = usuarioDoToken[token];
      return login ? new Response(JSON.stringify({ login })) : new Response('{}', { status: 401 });
    }
    if (u === 'https://github.com/login/oauth/access_token') return trocaDeCodigo();
    return new Response('inesperado', { status: 500 });
  }));
}

async function carregar<T>(modulo: string, comRedis = true): Promise<T> {
  vi.resetModules();
  process.env.GITHUB_CLIENT_ID = 'Iv23cliente';
  process.env.GITHUB_CLIENT_SECRET = 'segredo';
  process.env.GITHUB_APP_SLUG = 'commitei-app';
  process.env.GITHUB_OAUTH_CLIENT_ID = 'Ov23oauth';
  process.env.GITHUB_OAUTH_CLIENT_SECRET = 'segredo2';
  process.env.COMMITEI_SITE_URL = 'https://site.test/commitei/';
  if (comRedis) {
    process.env.UPSTASH_REDIS_REST_URL = 'https://redis.test';
    process.env.UPSTASH_REDIS_REST_TOKEN = 't';
  } else {
    delete process.env.UPSTASH_REDIS_REST_URL;
    delete process.env.UPSTASH_REDIS_REST_TOKEN;
  }
  return (await import(`../servidor/${modulo}.ts`)) as T;
}

type Rota = { GET?: (r: Request) => Promise<Response>; POST?: (r: Request) => Promise<Response> };
const TOKEN_ANA = 'ghu_ana_aaaaaaaaaaaaaaaaaaaa';
const TOKEN_BIA = 'ghu_bia_bbbbbbbbbbbbbbbbbbbb';

beforeEach(() => {
  redis = redisFalso();
  revogados = [];
  usuarioDoToken = { [TOKEN_ANA]: 'ana', [TOKEN_BIA]: 'bia' };
  trocaDeCodigo = () => new Response(JSON.stringify({ access_token: TOKEN_ANA }));
  ligarFetch();
});
afterEach(() => { vi.unstubAllGlobals(); });

describe('login', () => {
  it('manda para a autorização do GitHub App, sem escopo e com estado', async () => {
    const { GET } = await carregar<Rota>('login');
    const r = await GET!(new Request('https://app.test/api/login'));
    const destino = new URL(r.headers.get('location')!);
    expect(r.status).toBe(302);
    expect(destino.origin + destino.pathname).toBe('https://github.com/login/oauth/authorize');
    expect(destino.searchParams.get('scope')).toBeNull();
    expect(destino.searchParams.get('state')).toBeTruthy();
    const cookies = r.headers.getSetCookie();
    expect(cookies.some((c) => c.startsWith(`commitei_estado=${destino.searchParams.get('state')}`) && c.includes('HttpOnly'))).toBe(true);
  });

  it('com instalar=1, abre a escolha de conta ou organização e guarda o convite', async () => {
    const { GET } = await carregar<Rota>('login');
    const r = await GET!(new Request('https://app.test/api/login?instalar=1&convite=abcde23456'));
    expect(r.headers.get('location')).toMatch(/^https:\/\/github\.com\/apps\/commitei-app\/installations\/select_target\?state=/);
    expect(r.headers.getSetCookie().some((c) => c.startsWith('commitei_convite=abcde23456'))).toBe(true);
  });

  it('modo amplo: usa o OAuth App com escopo repo e marca o modo', async () => {
    const { GET } = await carregar<Rota>('login');
    const r = await GET!(new Request('https://app.test/api/login?modo=amplo&convite=abcde23456'));
    const destino = new URL(r.headers.get('location')!);
    expect(destino.searchParams.get('client_id')).toBe('Ov23oauth');
    expect(destino.searchParams.get('scope')).toBe('repo');
    expect(r.headers.getSetCookie().some((c) => c.startsWith('commitei_modo=amplo'))).toBe(true);
  });

  it('ignora um convite com formato estranho', async () => {
    const { GET } = await carregar<Rota>('login');
    const r = await GET!(new Request('https://app.test/api/login?convite=../../x'));
    expect(r.headers.getSetCookie().some((c) => c.startsWith('commitei_convite=;'))).toBe(true);
  });
});

describe('retorno do login', () => {
  const pedir = (q: string, cookie: string) => new Request(`https://app.test/api/entrar?${q}`, { headers: { cookie } });

  it('devolve o token só no fragmento e apaga os cookies', async () => {
    const { GET } = await carregar<Rota>('entrar');
    const r = await GET!(pedir('code=c1&state=e1', 'commitei_estado=e1; commitei_convite=abcde23456'));
    const destino = r.headers.get('location')!;
    expect(destino.startsWith('https://site.test/commitei/#')).toBe(true);
    const fragmento = new URLSearchParams(destino.split('#')[1]);
    expect(fragmento.get('login_token')).toBe(TOKEN_ANA);
    expect(fragmento.get('convite')).toBe('abcde23456');
    expect(destino.split('#')[0]).not.toContain(TOKEN_ANA);
    expect(r.headers.getSetCookie().every((c) => c.includes('Max-Age=0'))).toBe(true);
  });

  it('recusa quando o estado não bate', async () => {
    const { GET } = await carregar<Rota>('entrar');
    const r = await GET!(pedir('code=c1&state=outro', 'commitei_estado=e1'));
    expect(r.headers.get('location')).toContain('login_erro=invalido');
    expect(r.headers.get('location')).not.toContain('login_token');
  });

  it('avisa quando a pessoa cancela no GitHub', async () => {
    const { GET } = await carregar<Rota>('entrar');
    const r = await GET!(pedir('error=access_denied', ''));
    expect(r.headers.get('location')).toContain('login_erro=negado');
  });
});

describe('retorno do modo amplo', () => {
  it('troca o código com o OAuth App e avisa o modo ao site', async () => {
    let usado = '';
    trocaDeCodigo = () => new Response(JSON.stringify({ access_token: 'gho_amplo_aaaaaaaaaaaaaaaa' }));
    const original = globalThis.fetch;
    vi.stubGlobal('fetch', vi.fn(async (url: string, init: RequestInit = {}) => {
      if (String(url).includes('access_token')) usado = JSON.parse(String(init.body)).client_id;
      return original(url, init);
    }));
    const { GET } = await carregar<Rota>('entrar');
    const r = await GET!(new Request('https://app.test/api/entrar?code=c&state=e', { headers: { cookie: 'commitei_estado=e; commitei_modo=amplo' } }));
    const fragmento = new URLSearchParams(r.headers.get('location')!.split('#')[1]);
    expect(usado).toBe('Ov23oauth');
    expect(fragmento.get('login_modo')).toBe('amplo');
  });
});

describe('sair', () => {
  it('desfaz a autorização no app certo pelo prefixo do token', async () => {
    const { POST } = await carregar<Rota>('sair');
    expect((await POST!(new Request('https://app.test/api/sair', { method: 'POST', body: 'gho_amplo_aaaaaaaaaaaaaaaa' }))).status).toBe(200);
    expect((await POST!(new Request('https://app.test/api/sair', { method: 'POST', body: TOKEN_ANA }))).status).toBe(200);
    expect(revogados).toEqual(['Ov23oauth:gho_amplo_aaaaaaaaaaaaaaaa', `Iv23cliente:${TOKEN_ANA}`]);
  });

  it('invalida o token no GitHub', async () => {
    const { POST } = await carregar<Rota>('sair');
    const r = await POST!(new Request('https://app.test/api/sair', { method: 'POST', body: TOKEN_ANA }));
    expect(r.status).toBe(200);
    expect(revogados).toEqual([`Iv23cliente:${TOKEN_ANA}`]);
  });

  it('não chama o GitHub com um token mal formado', async () => {
    const { POST } = await carregar<Rota>('sair');
    const r = await POST!(new Request('https://app.test/api/sair', { method: 'POST', body: 'x y' }));
    expect(r.status).toBe(502);
    expect(revogados).toEqual([]);
  });
});

describe('convites', () => {
  async function criar(tipo = 'time') {
    const c = await carregar<Rota>('convite');
    const r = await c.POST!(new Request('https://app.test/api/convite', { method: 'POST', body: tipo, headers: { 'x-forwarded-for': '1.1.1.1' } }));
    return { c, ...(await r.json()) as { codigo: string; chave: string } };
  }
  const acao = (c: Rota, corpo: unknown) => c.POST!(new Request('https://app.test/api/convite', { method: 'POST', body: JSON.stringify(corpo) }));

  it('cria um convite e guarda a chave do dono só como hash', async () => {
    const { codigo, chave } = await criar();
    expect(codigo).toMatch(/^[a-z0-9]{10}$/);
    expect(chave.length).toBeGreaterThanOrEqual(32);
    expect(String(redis.db.get(`convite:${codigo}`))).not.toContain(chave);
  });

  it('sem Redis, explica o que falta', async () => {
    const c = await carregar<Rota>('convite', false);
    const r = await c.POST!(new Request('https://app.test/api/convite', { method: 'POST', body: 'time' }));
    expect(r.status).toBe(503);
    expect((await r.json()).erro).toContain('Redis');
  });

  it('só o dono remove gente ou fecha o convite', async () => {
    const { c, codigo, chave } = await criar();
    redis.hash(`convite:${codigo}:membros`).set('ana', JSON.stringify({ perfil: { usuario: 'ana' }, stats: { total: 1 } }));
    expect((await acao(c, { acao: 'remover', c: codigo, chave: 'errada', usuario: 'ana' })).status).toBe(403);
    expect((await acao(c, { acao: 'remover', c: codigo, chave, usuario: 'ana' })).status).toBe(200);
    expect(redis.hash(`convite:${codigo}:membros`).size).toBe(0);
    expect((await acao(c, { acao: 'fechar', c: codigo, chave })).status).toBe(200);
    expect((await c.GET!(new Request(`https://app.test/api/convite?c=${codigo}`))).status).toBe(404);
  });

  it('limita a criação de convites por endereço', async () => {
    const c = await carregar<Rota>('convite');
    const status: number[] = [];
    for (let i = 0; i < 11; i++) status.push((await c.POST!(new Request('https://app.test/api/convite', { method: 'POST', body: 'time', headers: { 'x-forwarded-for': '9.9.9.9' } }))).status);
    expect(status.slice(0, 10).every((s) => s === 200)).toBe(true);
    expect(status[10]).toBe(429);
    expect([...redis.db.keys()].some((k) => k.includes('9.9.9.9'))).toBe(false);
  });
});

describe('publicar no convite', () => {
  const stats = (usuario: string) => ({ usuario, nome: usuario, total: 3, desesperadas: [{ msg: 'segredo da empresa' }], palavras: [{ palavra: 'segredo', n: 2 }] });
  async function preparar(tipo: 'versus' | 'time' = 'versus') {
    const p = await carregar<Rota>('publicar');
    redis.db.set('convite:abcde23456', JSON.stringify({ tipo }));
    return p;
  }
  const enviar = (p: Rota, token: string, usuario: string, extra: Record<string, unknown> = {}) =>
    p.POST!(new Request('https://app.test/api/publicar', {
      method: 'POST',
      headers: { 'x-forwarded-for': '2.2.2.2' },
      body: JSON.stringify({ c: 'abcde23456', token, stats: stats(usuario), perfil: { usuario, nome: usuario }, ...extra }),
    }));

  it('guarda só números e commits leves, e invalida o token', async () => {
    const p = await preparar();
    const commits = [{ relogio: '2026-03-01T22:10:00', add: 3, del: 1, idiomas: { TypeScript: 3 }, repo: 'privado-1', msg: 'segredo' }, { relogio: 'lixo' }];
    const r = await enviar(p, TOKEN_ANA, 'ana', { commits });
    expect(await r.json()).toMatchObject({ ok: true, revogado: true });
    expect(revogados).toEqual([`Iv23cliente:${TOKEN_ANA}`]);
    const salvo = redis.hash('convite:abcde23456:membros').get('ana')!;
    expect(salvo).not.toContain('segredo');
    expect(salvo).not.toContain(TOKEN_ANA);
    const dados = JSON.parse(salvo);
    expect(dados.commits).toHaveLength(1);
    expect(dados.commits[0]).toMatchObject({ data: '2026-03-01', hora: 22, msg: '', repo: 'privado-1' });
    expect(dados.ate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('recusa números de outra pessoa e invalida o token mesmo assim', async () => {
    const p = await preparar();
    const r = await enviar(p, TOKEN_ANA, 'torvalds');
    expect(r.status).toBe(403);
    expect((await r.json()).revogado).toBe(true);
    expect(redis.hash('convite:abcde23456:membros').size).toBe(0);
  });

  it('não deixa entrar uma terceira pessoa no duelo, mas deixa quem já está atualizar', async () => {
    const p = await preparar('versus');
    usuarioDoToken.ghu_caio_cccccccccccccccccc = 'caio';
    expect((await enviar(p, TOKEN_ANA, 'ana')).status).toBe(200);
    expect((await enviar(p, TOKEN_BIA, 'bia')).status).toBe(200);
    expect((await enviar(p, 'ghu_caio_cccccccccccccccccc', 'caio')).status).toBe(409);
    expect((await enviar(p, TOKEN_ANA, 'ana')).status).toBe(200);
    expect(revogados).toHaveLength(4);
  });

  it('modo local: entra sem token, marcado como não verificado', async () => {
    const p = await preparar('time');
    const r = await p.POST!(new Request('https://app.test/api/publicar', { method: 'POST', headers: { 'x-forwarded-for': '3.3.3.3' }, body: JSON.stringify({ c: 'abcde23456', local: true, apelido: 'Duda', stats: stats('qualquer'), perfil: { usuario: 'qualquer' } }) }));
    expect(await r.json()).toMatchObject({ ok: true });
    const salvo = JSON.parse(redis.hash('convite:abcde23456:membros').get('local:duda')!);
    expect(salvo).toMatchObject({ verificado: false, perfil: { usuario: 'Duda' } });
    expect(revogados).toEqual([]);
  });

  it('modo local não pode usar o nome de quem já entrou com login', async () => {
    const p = await preparar('time');
    await enviar(p, TOKEN_ANA, 'ana');
    const r = await p.POST!(new Request('https://app.test/api/publicar', { method: 'POST', body: JSON.stringify({ c: 'abcde23456', local: true, apelido: 'ana', stats: stats('ana'), perfil: { usuario: 'ana' } }) }));
    expect(r.status).toBe(409);
  });

  it('convite inexistente: recusa e invalida o token', async () => {
    const p = await carregar<Rota>('publicar');
    const r = await enviar(p, TOKEN_ANA, 'ana');
    expect(r.status).toBe(404);
    expect(revogados).toEqual([`Iv23cliente:${TOKEN_ANA}`]);
  });
});
