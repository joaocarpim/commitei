import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ClienteGithub, ErroGithub, itemParaCommit, usuarioValido } from '../src/dados/github';
import { comandoUnix, lerLog } from '../src/dados/importar';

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

describe('importar log', () => {
  it('lê a saída real do comando, sem repetir worktrees e sem lockfiles', () => {
    const raiz = mkdtempSync(path.join(tmpdir(), 'commitei-log-'));
    const env = { ...process.env, GIT_CONFIG_GLOBAL: path.join(raiz, 'gitconfig'), GIT_AUTHOR_DATE: '2026-03-06T18:00:00-03:00', GIT_COMMITTER_DATE: '2026-03-06T18:00:00-03:00' };
    writeFileSync(env.GIT_CONFIG_GLOBAL, '[user]\n\temail = eu@x.com\n\tname = Eu\n[init]\n\tdefaultBranch = main\n');
    const git = (cwd: string, ...a: string[]) => execFileSync('git', ['-C', cwd, ...a], { env });
    for (const r of ['api', 'web']) {
      const dir = path.join(raiz, 'projetos', r);
      mkdirSync(dir, { recursive: true });
      git(dir, 'init', '-q');
      writeFileSync(path.join(dir, 'a.ts'), '1\n2\n3\n');
      writeFileSync(path.join(dir, 'package-lock.json'), '1\n'.repeat(50));
      git(dir, 'add', '.');
      git(dir, 'commit', '-q', '-m', `feat: ${r} agora vai`);
    }
    git(path.join(raiz, 'projetos', 'api'), 'worktree', 'add', '-q', path.join(raiz, 'projetos', 'api-wt'), '-b', 'w');
    const saida = execFileSync('bash', ['-c', comandoUnix(2026).replace(' > commitei.txt', '')], { cwd: raiz, env }).toString();
    const commits = lerLog(saida, 2026);
    expect(commits).toHaveLength(2);
    expect(commits.map((c) => c.repo).sort()).toEqual(['api', 'web']);
    expect(commits[0]).toMatchObject({ hora: 18, add: 3, idiomas: { TypeScript: 3 } });
  });

  it('aceita CRLF, BOM e lixo no arquivo', () => {
    const texto = '﻿@@abc\x1f2026-02-01T10:00:00-03:00\x1fmsg\x1frepo\r\n\r\n2\t1\tsrc/x.py\r\nlixo qualquer\r\n@@semdata\x1fnão é data\x1fx\x1fy\n';
    const c = lerLog(texto, 2026);
    expect(c).toHaveLength(1);
    expect(c[0]).toMatchObject({ msg: 'msg', repo: 'repo', add: 2, del: 1, idiomas: { Python: 3 } });
    expect(lerLog(texto, 2025)).toHaveLength(0);
  });
});
