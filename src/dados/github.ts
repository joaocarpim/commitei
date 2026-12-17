import type { Commit } from '../core/tipos';

// Busca os commits públicos de um perfil direto da API do GitHub, no navegador de quem visita.
// Sem login, a busca permite 10 consultas por minuto e 1.000 resultados por consulta:
// quando passa disso, a busca continua a partir da data mais antiga já recebida.

const API = 'https://api.github.com';

export interface Perfil {
  usuario: string;
  nome: string;
  avatar: string;
  estrelas: number | null;
}

export interface Progresso {
  etapa: string;
  recebidos: number;
  total: number;
  esperaAte?: number;
}

export class ErroGithub extends Error {
  constructor(message: string, readonly tipo: 'nao-encontrado' | 'limite' | 'rede' | 'outro') {
    super(message);
  }
}

interface ItemBusca {
  sha: string;
  parents: unknown[];
  commit: { author: { date: string }; message: string };
  repository: { name: string; full_name: string };
}

interface RespostaBusca {
  total_count: number;
  items: ItemBusca[];
}

export interface Repo {
  full_name: string;
  language: string | null;
  stargazers_count: number;
  fork: boolean;
  created_at?: string;
  pushed_at?: string;
  archived?: boolean;
  description?: string | null;
}

export type Buscador = typeof fetch;

const esperar = (ms: number, sinal?: AbortSignal): Promise<void> =>
  new Promise((ok, falha) => {
    const t = setTimeout(ok, ms);
    sinal?.addEventListener('abort', () => { clearTimeout(t); falha(new DOMException('Cancelado', 'AbortError')); }, { once: true });
  });

export function usuarioValido(texto: string): string | null {
  const u = texto.trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\/.*$/, '');
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(u) ? u : null;
}

export function itemParaCommit(item: ItemBusca): Commit | null {
  if (item.parents.length > 1) return null; // merge
  const iso = item.commit.author.date;
  const relogio = iso.slice(0, 19);
  return {
    hash: item.sha,
    relogio,
    data: relogio.slice(0, 10),
    hora: Number(relogio.slice(11, 13)),
    minuto: Number(relogio.slice(14, 16)),
    msg: item.commit.message.split('\n')[0].trim(),
    add: 0,
    del: 0,
    idiomas: {},
    repo: item.repository.full_name,
  };
}

export class ClienteGithub {
  constructor(
    private readonly buscar: Buscador = (...a) => fetch(...a),
    private readonly aoEsperar: (ate: number) => void = () => {},
    private readonly dormir: (ms: number, sinal?: AbortSignal) => Promise<void> = esperar,
  ) {}

  private ultimaBusca = 0;

  private async pedir<T>(caminho: string, sinal?: AbortSignal): Promise<T> {
    for (let tentativa = 0; tentativa < 5; tentativa++) {
      if (caminho.startsWith('/search/')) {
        const espera = this.ultimaBusca + 1500 - Date.now();
        if (espera > 0) await this.dormir(espera, sinal);
        this.ultimaBusca = Date.now();
      }
      let r: Response;
      try {
        r = await this.buscar(API + caminho, { headers: { Accept: 'application/vnd.github+json' }, signal: sinal });
      } catch (e) {
        if ((e as Error).name === 'AbortError') throw e;
        throw new ErroGithub('Não consegui falar com o GitHub. Confira a sua conexão.', 'rede');
      }
      if (r.ok) return (await r.json()) as T;
      if (r.status === 404 || r.status === 422) throw new ErroGithub('nao-encontrado', 'nao-encontrado');
      const restante = r.headers.get('x-ratelimit-remaining');
      const reset = Number(r.headers.get('x-ratelimit-reset'));
      const corpo = r.status === 403 || r.status === 429 ? await r.text().catch(() => '') : '';
      // Limite secundário: o GitHub freia rajadas de busca sem zerar a cota.
      const secundario = /secondary rate limit/i.test(corpo);
      if ((r.status === 403 || r.status === 429) && (restante === '0' || r.headers.get('retry-after') || secundario)) {
        const retry = Number(r.headers.get('retry-after'));
        const ate = retry ? Date.now() + retry * 1000 : secundario ? Date.now() + 30000 * (tentativa + 1) : reset * 1000 + 1000;
        const ms = ate - Date.now();
        if (ms > 5 * 60 * 1000) {
          throw new ErroGithub('O GitHub limitou as consultas da sua rede por um tempo. Tente de novo mais tarde ou use a importação do log.', 'limite');
        }
        this.aoEsperar(ate);
        await this.dormir(Math.max(0, ms), sinal);
        continue;
      }
      throw new ErroGithub(`O GitHub respondeu com erro ${r.status}.`, 'outro');
    }
    throw new ErroGithub('O GitHub continuou recusando as consultas. Tente de novo em alguns minutos.', 'limite');
  }

  async perfil(usuario: string, sinal?: AbortSignal): Promise<{ perfil: Perfil; repos: Repo[] }> {
    let u: { login: string; name: string | null; avatar_url: string };
    try {
      u = await this.pedir(`/users/${encodeURIComponent(usuario)}`, sinal);
    } catch (e) {
      if (e instanceof ErroGithub && e.tipo === 'nao-encontrado') throw new ErroGithub(`Não achei o perfil @${usuario} no GitHub.`, 'nao-encontrado');
      throw e;
    }
    let repos: Repo[] = [];
    try {
      repos = await this.pedir<Repo[]>(`/users/${encodeURIComponent(u.login)}/repos?per_page=100&sort=pushed&type=owner`, sinal);
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e;
    }
    const estrelas = repos.length ? repos.filter((r) => !r.fork).reduce((a, r) => a + r.stargazers_count, 0) : null;
    return { perfil: { usuario: u.login, nome: u.name || u.login, avatar: u.avatar_url, estrelas }, repos };
  }

  async commits(usuario: string, ano: number, aoProgresso: (p: Progresso) => void = () => {}, sinal?: AbortSignal): Promise<Commit[]> {
    const porHash = new Map<string, Commit>();
    let fim = `${ano}-12-31`;
    let total = 0;
    for (let rodada = 0; rodada < 30; rodada++) {
      let maisAntiga = '';
      let pagina = 1;
      let cheia = false;
      for (; pagina <= 10; pagina++) {
        const q = encodeURIComponent(`author:${usuario} author-date:${ano}-01-01..${fim}`);
        let r: RespostaBusca;
        try {
          r = await this.pedir<RespostaBusca>(`/search/commits?q=${q}&sort=author-date&order=desc&per_page=100&page=${pagina}`, sinal);
        } catch (e) {
          if (e instanceof ErroGithub && e.tipo === 'nao-encontrado') throw new ErroGithub(`Não achei o perfil @${usuario} no GitHub.`, 'nao-encontrado');
          throw e;
        }
        if (rodada === 0 && pagina === 1) total = r.total_count;
        for (const item of r.items) {
          const c = itemParaCommit(item);
          if (c && c.data.startsWith(`${ano}-`)) porHash.set(c.hash, c);
          const d = item.commit.author.date.slice(0, 10);
          if (!maisAntiga || d < maisAntiga) maisAntiga = d;
        }
        aoProgresso({ etapa: 'Lendo os commits', recebidos: porHash.size, total: Math.max(total, porHash.size) });
        if (r.items.length < 100) break;
        if (pagina === 10) cheia = true;
      }
      // Até 1.000 resultados por busca: se encheu, continua a partir da data mais antiga.
      if (!cheia || !maisAntiga || maisAntiga === fim || maisAntiga < `${ano}-01-01`) break;
      fim = maisAntiga;
    }
    return [...porHash.values()].sort((a, b) => (a.relogio < b.relogio ? -1 : a.relogio > b.relogio ? 1 : 0));
  }

  // Linguagem de cada commit pela linguagem principal do repositório.
  async linguagens(commits: Commit[], repos: Repo[], sinal?: AbortSignal): Promise<void> {
    const conhecidas = new Map(repos.map((r) => [r.full_name.toLowerCase(), r.language]));
    const contagem = new Map<string, number>();
    for (const c of commits) contagem.set(c.repo, (contagem.get(c.repo) || 0) + 1);
    const faltam = [...contagem.entries()]
      .filter(([nome]) => !conhecidas.has(nome.toLowerCase()))
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    for (const [nome] of faltam) {
      try {
        const r = await this.pedir<Repo>(`/repos/${nome}`, sinal);
        conhecidas.set(nome.toLowerCase(), r.language);
      } catch (e) {
        if ((e as Error).name === 'AbortError') throw e;
        conhecidas.set(nome.toLowerCase(), null);
      }
    }
    for (const c of commits) {
      const lang = conhecidas.get(c.repo.toLowerCase());
      if (lang) c.idiomas = { [lang]: 1 };
    }
  }
}
