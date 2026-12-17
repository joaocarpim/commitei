import { describe, expect, it } from 'vitest';
import { ClienteGithub, ErroGithub, itemParaCommit, usuarioValido } from '../src/dados/github';

function item(sha: string, date: string, msg = 'feat: x', parents = 1, repo = 'eu/app') {
  return { sha, parents: Array(parents).fill({}), commit: { author: { date }, message: msg }, repository: { name: repo.split('/')[1], full_name: repo } };
}

function resposta(corpo: unknown, status = 200, cabecalhos: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(corpo), { status, headers: { 'content-type': 'application/json', ...cabecalhos } });
}

describe('usuário', () => {
  it('aceita @, link e nome', () => {
    expect(usuarioValido('@joaocarpim')).toBe('joaocarpim');
    expect(usuarioValido('https://github.com/joaocarpim/commitei')).toBe('joaocarpim');
    expect(usuarioValido(' Ana-Dev ')).toBe('Ana-Dev');
    expect(usuarioValido('-ruim')).toBeNull();
    expect(usuarioValido('a b')).toBeNull();
    expect(usuarioValido('')).toBeNull();
  });
});

describe('item da busca', () => {
  it('guarda o relógio do commit e ignora merge', () => {
    const c = itemParaCommit(item('a', '2026-04-01T23:30:00.000+09:00', 'tarde\n\ncorpo'))!;
    expect(c.hora).toBe(23);
    expect(c.data).toBe('2026-04-01');
    expect(c.msg).toBe('tarde');
    expect(itemParaCommit(item('m', '2026-04-01T10:00:00.000-03:00', 'Merge', 2))).toBeNull();
  });
});

describe('ClienteGithub', () => {
  it('pagina, continua depois de 1.000 resultados e espera a cota', async () => {
    const pedidos: string[] = [];
    const esperas: number[] = [];
    let limiteDado = false;
    // 1.050 commits: 1.000 na primeira busca (10 páginas), 50 na segunda.
    const todos = Array.from({ length: 1050 }, (_, i) => {
      const dia = String(1 + Math.floor((1049 - i) / 6)).padStart(3, '0');
      const d = new Date(Date.UTC(2026, 0, Number(dia))).toISOString().slice(0, 10);
      return item(`s${i}`, `${d}T12:00:00.000-03:00`);
    });
    const falso = async (url: string | URL | Request): Promise<Response> => {
      const u = new URL(String(url));
      pedidos.push(u.pathname + u.search);
      if (!limiteDado && pedidos.length === 3) {
        limiteDado = true;
        return resposta({ message: 'rate' }, 403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 2) });
      }
      const q = u.searchParams.get('q')!;
      const fim = q.match(/\.\.(\d{4}-\d{2}-\d{2})/)![1];
      const pagina = Number(u.searchParams.get('page'));
      const filtrados = todos.filter((t) => t.commit.author.date.slice(0, 10) <= fim);
      return resposta({ total_count: filtrados.length, items: filtrados.slice((pagina - 1) * 100, Math.min(pagina * 100, 1000)) });
    };
    const cliente = new ClienteGithub(falso as typeof fetch, (ate) => esperas.push(ate), async () => {});
    const commits = await cliente.commits('eu', 2026);
    expect(commits).toHaveLength(1050);
    expect(esperas).toHaveLength(1);
    expect(pedidos.filter((p) => p.includes('2026-12-31')).length).toBe(11); // 10 páginas + a repetida depois da pausa
    expect(pedidos.some((p) => !p.includes('2026-12-31'))).toBe(true);
    expect(commits[0].relogio < commits[commits.length - 1].relogio).toBe(true);
  });

  it('espera e tenta de novo no limite secundário', async () => {
    let n = 0;
    const esperas: number[] = [];
    const falso = async (): Promise<Response> => {
      n++;
      if (n === 1) return resposta({ message: 'You have exceeded a secondary rate limit.' }, 403, {});
      return resposta({ total_count: 1, items: [item('a', '2026-02-01T10:00:00.000-03:00')] });
    };
    const cliente = new ClienteGithub(falso as typeof fetch, (ate) => esperas.push(ate), async () => {});
    const commits = await cliente.commits('eu', 2026);
    expect(commits).toHaveLength(1);
    expect(esperas).toHaveLength(1);
  });

  it('perfil inexistente vira mensagem clara', async () => {
    const cliente = new ClienteGithub((async () => resposta({ message: 'Not Found' }, 404)) as typeof fetch);
    await expect(cliente.perfil('ninguem')).rejects.toThrow('Não achei o perfil @ninguem no GitHub.');
  });

  it('limite longo desiste com orientação', async () => {
    const cliente = new ClienteGithub((async () => resposta({}, 403, { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 3600) })) as typeof fetch);
    await expect(cliente.commits('eu', 2026)).rejects.toBeInstanceOf(ErroGithub);
  });

  it('linguagem pelo repositório', async () => {
    const cliente = new ClienteGithub((async () => resposta({ full_name: 'org/api', language: 'Go', stargazers_count: 0, fork: false })) as typeof fetch);
    const commits = [itemParaCommit(item('a', '2026-01-02T10:00:00.000-03:00', 'x', 1, 'eu/app'))!, itemParaCommit(item('b', '2026-01-03T10:00:00.000-03:00', 'x', 1, 'org/api'))!];
    await cliente.linguagens(commits, [{ full_name: 'eu/app', language: 'TypeScript', stargazers_count: 3, fork: false }]);
    expect(commits.map((c) => c.idiomas)).toEqual([{ TypeScript: 1 }, { Go: 1 }]);
  });
});

describe('login e repositórios privados', () => {
  const itemPrivado = (sha: string, repo: string) => ({ ...item(sha, '2026-03-01T10:00:00.000-03:00', 'x', 1, repo), repository: { name: repo.split('/')[1], full_name: repo, private: true } });

  it('manda o token e troca o nome de repositório privado por apelido', async () => {
    const vistos: { url: string; auth: string | null }[] = [];
    const cliente = new ClienteGithub(
      (async (url: string, init?: RequestInit) => {
        vistos.push({ url, auth: new Headers(init?.headers).get('authorization') });
        return resposta({ total_count: 2, items: [itemPrivado('a', 'empresa/segredo'), item('b', '2026-03-02T10:00:00.000-03:00', 'y', 1, 'eu/publico')] });
      }) as typeof fetch,
      () => {},
      async () => {},
      'tok123',
    );
    const commits = await cliente.commits('eu', 2026, () => {}, undefined, true);
    expect(vistos[0].auth).toBe('Bearer tok123');
    expect(decodeURIComponent(vistos[0].url)).not.toContain('is:public');
    expect(commits.map((c) => c.repo).sort()).toEqual(['eu/publico', 'privado-1']);
    expect(JSON.stringify(commits)).not.toContain('segredo');
  });

  it('logado, perfis de outras pessoas só entram com repositórios públicos', async () => {
    const urls: string[] = [];
    const cliente = new ClienteGithub(
      (async (url: string) => { urls.push(decodeURIComponent(url)); return resposta({ total_count: 0, items: [] }); }) as typeof fetch,
      () => {}, async () => {}, 'tok123',
    );
    await cliente.commits('colega', 2026, () => {}, undefined, false);
    expect(urls[0]).toContain('is:public');
  });

  it('avisa quando a sessão expirou', async () => {
    const cliente = new ClienteGithub((async () => resposta({}, 401)) as typeof fetch, () => {}, async () => {}, 'velho');
    await expect(cliente.commits('eu', 2026, () => {}, undefined, true)).rejects.toMatchObject({ tipo: 'sessao' });
  });
});

describe('texto de commits privados', () => {
  it('some dos cartões, mas os commits continuam contando', async () => {
    const { calcular } = await import('../src/core/stats');
    const { renderCartoes } = await import('../src/core/render');
    const { semTextoPrivado, commitsLeves } = await import('../src/core/privacidade');
    const base = { add: 1, del: 0, idiomas: {}, minuto: 0 };
    const commits = Array.from({ length: 24 }, (_, i) => ({
      ...base, hash: `h${i}`, relogio: `2026-05-${String(1 + i).padStart(2, '0')}T03:00:00`, data: `2026-05-${String(1 + i).padStart(2, '0')}`, hora: 3,
      msg: i % 2 ? 'socorro hotfix pagamento clientex urgente' : 'feat: tela publica',
      repo: i % 2 ? 'privado-1' : 'eu/publico',
    }));
    const s = calcular(semTextoPrivado(commits), { ano: 2026, usuario: 'eu', nome: 'Eu', fonte: 'github' });
    expect(s.total).toBe(24);
    const svg = renderCartoes(s).map((c) => c.svg).join('');
    expect(svg).not.toMatch(/clientex|pagamento/);
    expect(JSON.stringify(commitsLeves(commits))).not.toMatch(/clientex|hash|msg/);
  });
});
