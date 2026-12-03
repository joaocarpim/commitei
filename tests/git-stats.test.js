import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { acharRepositorios, agruparRepositorios, coletar } from '../src/git.js';
import { calcular, pontuarDesespero } from '../src/stats.js';
import { commitar, criarRepo, git, pastaTemporaria } from './ajuda.js';

const EU = 'eu@exemplo.com';

async function cenario() {
  const raiz = pastaTemporaria();
  const a = criarRepo(path.join(raiz, 'projetos', 'api'), EU);
  const b = criarRepo(path.join(raiz, 'projetos', 'web'), EU);
  // Dias seguidos (5, 6, 7 de março), depois pausa, depois dia cheio.
  commitar(a, { data: '2026-03-05T23:41:12-03:00', msg: 'feat: login', arquivos: { 'src/a.ts': 'a\nb\nc\n' } });
  commitar(a, { data: '2026-03-06T00:10:00-03:00', msg: 'fix: ajuste no login', arquivos: { 'src/b.ts': '1\n2\n' } });
  commitar(a, { data: '2026-03-07T10:00:00-03:00', msg: 'wip' });
  commitar(b, { data: '2026-03-20T09:00:00-03:00', msg: 'Corrigindo de novo!!!', arquivos: { 'index.php': '<?php\n' } });
  commitar(b, { data: '2026-03-20T09:30:00-03:00', msg: 'corrigindo de novo!!!' });
  commitar(b, { data: '2026-03-20T22:00:00-03:00', msg: 'ajuste' });
  // Fuso diferente: vale o relógio gravado no commit.
  commitar(b, { data: '2026-04-01T23:30:00+09:00', msg: 'tarde em Tóquio' });
  // Outro autor, outro ano.
  commitar(b, { data: '2026-04-02T10:00:00-03:00', msg: 'de outra pessoa', email: 'outra@exemplo.com' });
  commitar(b, { data: '2025-12-30T10:00:00-03:00', msg: 'ano passado' });
  return { raiz, a, b };
}

test('acha repositórios, conta worktrees uma vez e junta os commits', async () => {
  const { raiz, a } = await cenario();
  git(a, 'worktree', 'add', '-q', path.join(raiz, 'projetos', 'api-wt'), '-b', 'feature');
  commitar(path.join(raiz, 'projetos', 'api-wt'), { data: '2026-05-10T14:00:00-03:00', msg: 'na worktree' });

  const pastas = await acharRepositorios(raiz);
  assert.equal(pastas.length, 3);
  const repos = await agruparRepositorios(pastas);
  assert.equal(repos.length, 2);
  assert.deepEqual(repos.map((r) => r.nome).sort(), ['api', 'web']);

  const commits = await coletar(repos, { emails: [EU], ano: 2026 });
  assert.equal(commits.length, 8); // 3 + 4 em web + 1 na worktree; sem a outra pessoa e sem 2025
  assert.ok(commits.some((c) => c.msg === 'na worktree'));
  assert.ok(!commits.some((c) => c.msg === 'de outra pessoa'));
  assert.ok(!commits.some((c) => c.msg === 'ano passado'));
});

test('stash e merges não entram na conta', async () => {
  const raiz = pastaTemporaria();
  const r = criarRepo(path.join(raiz, 'r'), EU);
  commitar(r, { data: '2026-02-01T10:00:00-03:00', msg: 'base' });
  git(r, 'checkout', '-q', '-b', 'x');
  commitar(r, { data: '2026-02-02T10:00:00-03:00', msg: 'na branch' });
  git(r, 'checkout', '-q', 'main');
  commitar(r, { data: '2026-02-03T10:00:00-03:00', msg: 'na main' });
  commitar(r, { data: '2026-02-04T10:00:00-03:00', msg: 'merge da branch', extra: ['--allow-empty'] });
  // Merge de verdade.
  git(r, 'merge', '-q', '--no-ff', 'x', '-m', 'Merge branch x');
  // Stash: cria um commit em refs/stash.
  commitar(r, { data: '2026-02-05T10:00:00-03:00', msg: 'antes do stash' });
  const fs = await import('node:fs');
  fs.writeFileSync(path.join(r, 'sujo.txt'), 'sujo');
  git(r, 'add', 'sujo.txt');
  git(r, 'stash', 'push', '-q');

  const repos = await agruparRepositorios(await acharRepositorios(raiz));
  const commits = await coletar(repos, { emails: [EU], ano: 2026 });
  const msgs = commits.map((c) => c.msg);
  assert.ok(!msgs.some((m) => /Merge branch/.test(m)), 'merge não conta');
  assert.ok(!msgs.some((m) => /WIP on|index on/.test(m)), 'stash não conta');
  assert.ok(msgs.includes('na branch'), 'branch que não foi para a main conta');
});

test('estatísticas: horário do relógio do commit, sequência, pausa e dia mais cheio', async () => {
  const { raiz } = await cenario();
  const repos = await agruparRepositorios(await acharRepositorios(raiz));
  const commits = await coletar(repos, { emails: [EU], ano: 2026 });
  const s = calcular(commits, { ano: 2026, nome: 'Eu' });

  assert.equal(s.total, 7);
  assert.equal(s.nRepos, 2);
  assert.equal(s.dias, 5);
  assert.equal(s.horas[23], 2, 'o commit de Tóquio vale 23h do relógio dele');
  assert.equal(s.madrugada, 1, 'só o das 00:10');
  assert.deepEqual(s.sequencia, { dias: 3, inicio: '2026-03-05', fim: '2026-03-07' });
  assert.deepEqual(s.pausa, { dias: 12, de: '2026-03-08', ate: '2026-03-19' });
  assert.equal(s.diaInsano.data, '2026-03-20');
  assert.equal(s.diaInsano.commits, 3);
  assert.equal(s.diaInsano.primeiro, '09:00');
  assert.equal(s.diaInsano.ultimo, '22:00');
  assert.equal(s.contagens.fix, 1);
  assert.equal(s.contagens.ajuste, 2);
  assert.equal(s.contagens.wip, 1);
  assert.equal(s.linhasAdd, 3 + 2 + 5); // a.ts, b.ts e uma linha em cada um dos outros 5 commits
});

test('linguagens ignoram lockfiles e markdown', async () => {
  const raiz = pastaTemporaria();
  const r = criarRepo(path.join(raiz, 'r'), EU);
  commitar(r, {
    data: '2026-06-01T10:00:00-03:00',
    msg: 'tudo junto',
    arquivos: {
      'a.ts': '1\n2\n3\n4\n',
      'b.py': '1\n2\n',
      'package-lock.json': '1\n'.repeat(500),
      'README.md': '1\n'.repeat(100),
      'dist/x.js': '1\n'.repeat(100),
    },
  });
  const repos = await agruparRepositorios(await acharRepositorios(raiz));
  const s = calcular(await coletar(repos, { emails: [EU], ano: 2026 }), { ano: 2026 });
  assert.deepEqual(s.idiomas.map((i) => i.nome), ['TypeScript', 'Python']);
  assert.equal(s.linhasAdd, 4 + 2 + 100); // README conta como linha, lock e dist não
});

test('mensagem desesperada: pontua repetição, gritaria e frases', () => {
  assert.ok(pontuarDesespero('agora vai!!!', 14, 0) >= 7);
  assert.ok(pontuarDesespero('de novo', 3, 2) >= 9);
  assert.ok(pontuarDesespero('feat: nova tela de cadastro', 14, 0) < 3);
  assert.ok(pontuarDesespero('FUNCIONA POR FAVOR', 14, 0) >= 7);
});

test('sem nenhum commit não quebra', () => {
  const s = calcular([], { ano: 2026 });
  assert.equal(s.total, 0);
  assert.equal(s.sequencia.dias, 0);
  assert.equal(s.diaInsano, null);
});

test('perfil "Rajada" só vale com dias suficientes para ter o que concentrar', () => {
  const poucos = [
    { hash: 'a', relogio: '2026-05-01T10:00:00', data: '2026-05-01', hora: 10, minuto: 0, msg: 'x', add: 1, del: 0, idiomas: {}, repo: 'r' },
    { hash: 'b', relogio: '2026-05-02T10:00:00', data: '2026-05-02', hora: 10, minuto: 0, msg: 'y', add: 1, del: 0, idiomas: {}, repo: 'r' },
  ];
  assert.notEqual(calcular(poucos, { ano: 2026 }).persona.id, 'rajada');
});
