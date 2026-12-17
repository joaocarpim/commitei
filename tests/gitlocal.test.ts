import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { commitsDe, comandoBash, emailsPorQuantidade, lerArquivoLocal } from '../src/core/gitlocal';
import { calcular } from '../src/core/stats';
import { renderCartoes } from '../src/core/render';

const ARQUIVO = [
  '##repo\t./clientes/banco-x/api',
  '##c\tabc1234\t2026-03-10T23:41:12-03:00\tEu@Empresa.com',
  '10\t2\tsrc/pagamento.ts',
  '5\t0\tpackage-lock.json',
  '-\t-\tlogo.png',
  '',
  '##c\tdef5678\t2025-12-31T10:00:00-03:00\teu@empresa.com',
  '1\t1\tvelho.ts',
  '##repo\t./pessoal/site',
  '##c\tabc1234\t2026-03-10T23:41:12-03:00\teu@empresa.com',
  '10\t2\tsrc/pagamento.ts',
  '##c\t9999999\t2026-07-01T08:05:00+00:00\toutra@pessoa.com',
  '3\t0\tsrc/{a => b}/x.py',
].join('\n');

describe('modo local', () => {
  it('lê o arquivo, tira repetidos e o ano errado, e esconde os repositórios', () => {
    const r = lerArquivoLocal(ARQUIVO, 2026);
    expect(r.repositorios).toBe(2);
    expect(emailsPorQuantidade(r)).toEqual([{ email: 'eu@empresa.com', commits: 1 }, { email: 'outra@pessoa.com', commits: 1 }]);
    const [c] = commitsDe(r, ['eu@empresa.com']);
    expect(c).toMatchObject({ relogio: '2026-03-10T23:41:12', hora: 23, add: 10, del: 2, msg: '', repo: 'privado-1', idiomas: { TypeScript: 12 } });
    expect(JSON.stringify(r.porEmail.get('outra@pessoa.com'))).toContain('"Python"');
  });

  it('nenhum caminho de pasta ou arquivo chega aos cartões', () => {
    const r = lerArquivoLocal(ARQUIVO, 2026);
    const s = calcular(commitsDe(r, ['eu@empresa.com', 'outra@pessoa.com']), { ano: 2026, nome: 'Eu', fonte: 'log' });
    const svg = renderCartoes(s).map((x) => x.svg).join('');
    expect(svg).not.toMatch(/banco-x|clientes|pagamento|pessoal/);
    expect(svg).toContain('Feito na sua máquina');
  });

  it('aceita o arquivo do Windows (BOM e CRLF)', () => {
    const r = lerArquivoLocal('\uFEFF' + ARQUIVO.replace(/\n/g, '\r\n'), 2026);
    expect(commitsDe(r, ['eu@empresa.com'])).toHaveLength(1);
  });

  it('o comando de verdade gera um arquivo que o leitor entende', () => {
    const pasta = mkdtempSync(join(tmpdir(), 'commitei-'));
    const repo = join(pasta, 'empresa', 'servico');
    mkdirSync(repo, { recursive: true });
    const git = (...a: string[]) => execFileSync('git', a, { cwd: repo, env: { ...process.env, GIT_AUTHOR_DATE: '2026-05-04T02:30:00-03:00', GIT_COMMITTER_DATE: '2026-05-04T02:30:00-03:00' } });
    git('init', '-q');
    git('-c', 'user.email=eu@empresa.com', '-c', 'user.name=Eu', 'commit', '-q', '--allow-empty', '-m', 'segredo do cliente');
    writeFileSync(join(repo, 'a.go'), 'package main\n');
    git('add', '.');
    git('-c', 'user.email=eu@empresa.com', '-c', 'user.name=Eu', 'commit', '-q', '-m', 'outro segredo');
    execFileSync('bash', ['-c', comandoBash(2026)], { cwd: pasta });
    const texto = readFileSync(join(pasta, 'commitei-2026.txt'), 'utf8');
    expect(texto).not.toContain('segredo');
    const commits = commitsDe(lerArquivoLocal(texto, 2026), ['eu@empresa.com']);
    expect(commits).toHaveLength(2);
    expect(commits[0].hora).toBe(2);
    expect(commits.some((c) => c.idiomas.Go)).toBe(true);
  });
});
