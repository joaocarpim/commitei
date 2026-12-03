import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { main } from '../src/cli.js';
import { calcular } from '../src/stats.js';
import { montarPagina, CSP } from '../src/pagina.js';
import { renderCartoes } from '../src/render.js';
import { commitsDeDemonstracao } from '../src/demo.js';
import { commitar, criarRepo, pastaTemporaria } from './ajuda.js';

const EU = 'eu@exemplo.com';

function saidaEmMemoria() {
  let texto = '';
  return { write: (t) => { texto += t; }, isTTY: false, pegar: () => texto };
}

async function rodar(args) {
  const saida = saidaEmMemoria();
  const erro = saidaEmMemoria();
  const codigo = await main(args, { saida, erro });
  return { codigo, saida: saida.pegar(), erro: erro.pegar() };
}

test('cli: acha repositórios na pasta, grava a página e resume no terminal', async () => {
  const raiz = pastaTemporaria();
  const a = criarRepo(path.join(raiz, 'p', 'api'), EU);
  commitar(a, { data: '2026-03-05T23:41:12-03:00', msg: 'segredo-do-cliente-xyz', arquivos: { 'a.ts': '1\n2\n' } });
  commitar(a, { data: '2026-03-06T10:00:00-03:00', msg: 'ajuste' });
  const html = path.join(raiz, 'saida.html');
  const r = await rodar([raiz, '--eu', EU, '--ano', '2026', '--saida', html, '--sem-abrir']);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(r.saida, /2 commits em 2 dias/);
  assert.ok(existsSync(html));
  const pagina = readFileSync(html, 'utf8');
  assert.ok(pagina.includes(CSP));
  assert.ok(pagina.includes('segredo-do-cliente-xyz'), 'sem a opção, a mensagem pode aparecer');
});

test('cli: --sem-mensagens não deixa texto de commit na página', async () => {
  const raiz = pastaTemporaria();
  const a = criarRepo(path.join(raiz, 'api'), EU);
  commitar(a, { data: '2026-03-05T23:41:12-03:00', msg: 'segredo-do-cliente-xyz' });
  const html = path.join(raiz, 's.html');
  const r = await rodar([raiz, '--eu', EU, '--ano', '2026', '--saida', html, '--sem-abrir', '--sem-mensagens']);
  assert.equal(r.codigo, 0, r.erro);
  assert.ok(!readFileSync(html, 'utf8').includes('segredo-do-cliente-xyz'));
  assert.ok(!r.saida.includes('segredo-do-cliente-xyz'));
});

test('cli: sem repositório, sem commits e opção errada dão mensagem clara', async () => {
  const vazio = pastaTemporaria();
  let r = await rodar([vazio, '--sem-abrir']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Não achei nenhum repositório/);

  const raiz = pastaTemporaria();
  const a = criarRepo(path.join(raiz, 'r'), EU);
  commitar(a, { data: '2026-03-05T10:00:00-03:00', msg: 'x' });
  r = await rodar([raiz, '--eu', 'outro@exemplo.com', '--ano', '2026', '--sem-abrir']);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /Não achei commits seus em 2026/);

  r = await rodar(['--banana']);
  assert.equal(r.codigo, 2);
  assert.match(r.erro, /Não conheço a opção/);
});

test('cli: --json imprime estatísticas válidas e não grava página', async () => {
  const raiz = pastaTemporaria();
  const a = criarRepo(path.join(raiz, 'r'), EU);
  commitar(a, { data: '2026-03-05T10:00:00-03:00', msg: 'x' });
  const r = await rodar([raiz, '--eu', EU, '--ano', '2026', '--json']);
  assert.equal(r.codigo, 0);
  assert.equal(JSON.parse(r.saida).total, 1);
});

test('página: mensagem maliciosa não escapa do JSON nem do SVG', () => {
  const ruim = '</script><img src=x onerror=alert(1)> & "aspas" \'simples\'';
  const commits = commitsDeDemonstracao(2026).slice(0, 30);
  commits[0].msg = ruim;
  commits[0].relogio = '2026-01-01T03:00:00';
  const s = calcular(commits, { ano: 2026, nome: '<b>Eu</b>' });
  s.desesperadas = [{ msg: ruim, data: '2026-01-01', hora: '03:00', pontos: 9 }];
  s.palavras = [{ palavra: '</text><script>', n: 3 }];
  const pagina = montarPagina(s, { nome: '<b>Eu</b>' });
  assert.ok(!pagina.includes('</script><img'), 'o JSON embutido tem < escapado');
  const cartoes = renderCartoes(s, { nome: '<b>Eu</b>' });
  for (const c of cartoes) {
    assert.ok(!c.svg.includes('<script'), c.id);
    assert.ok(!c.svg.includes('<img'), c.id);
    assert.ok(!c.svg.includes('<b>'), c.id);
  }
});

test('cartões: 13 no exemplo, um a menos sem a mensagem, versus com amigo, todos SVG bem formado', () => {
  const s = calcular(commitsDeDemonstracao(2026), { ano: 2026, nome: 'Ana' });
  const todos = [...renderCartoes(s, { amigo: { commitei: 1, nome: '<i>Dan</i>', total: 10 } })];
  assert.equal(renderCartoes(s).length, 13);
  assert.equal(renderCartoes(s, { mensagem: -1 }).length, 12);
  assert.equal(todos.length, 14);
  assert.equal(todos[13].id, 'versus');
  assert.ok(!todos[13].svg.includes('<i>'));
  assert.deepEqual(renderCartoes(calcular([], { ano: 2026 })), []);
  const dir = pastaTemporaria();
  for (const c of todos) {
    const arq = path.join(dir, `${c.id}.svg`);
    writeFileSync(arq, c.svg);
    execFileSync('xmllint', ['--noout', arq]); // lança se não for XML válido
  }
});

test('página: não depende de nada externo', () => {
  const s = calcular(commitsDeDemonstracao(2026), { ano: 2026, nome: 'Ana' });
  const pagina = montarPagina(s);
  assert.ok(!/(src|href)=["']https?:/i.test(pagina));
  assert.ok(!/url\(https?:/i.test(pagina));
  assert.ok(!/fetch\(|XMLHttpRequest|WebSocket|sendBeacon/.test(pagina));
});

test('terminal: singular e plural certos', async () => {
  const { resumoTerminal } = await import('../src/terminal.js');
  const um = [{ hash: 'a', relogio: '2026-05-01T10:00:00', data: '2026-05-01', hora: 10, minuto: 0, msg: 'x', add: 1, del: 0, idiomas: {}, repo: 'r' }];
  const texto = resumoTerminal(calcular(um, { ano: 2026 }));
  assert.match(texto, /1 commit em 1 dia, 1 projeto/);
  assert.match(texto, /Maior sequência: 1 dia \(/);
  assert.doesNotMatch(texto, /1 dias|1 commits|1 projetos/);
});

test('cli: --figurinha grava só números e --vs coloca o versus na página', async () => {
  const raiz = pastaTemporaria();
  const a = criarRepo(path.join(raiz, 'api'), EU);
  commitar(a, { data: '2026-03-06T18:00:00-03:00', msg: 'segredo-do-cliente-xyz' }); // sexta, 18h
  const fig = path.join(raiz, 'fig.json');
  let r = await rodar([raiz, '--eu', EU, '--ano', '2026', '--sem-abrir', '--saida', path.join(raiz, 'a.html'), '--figurinha', fig, '--nome', 'Eu']);
  assert.equal(r.codigo, 0, r.erro);
  const conteudo = readFileSync(fig, 'utf8');
  assert.ok(!conteudo.includes('segredo'));
  assert.ok(!conteudo.includes('api'));
  assert.equal(JSON.parse(conteudo).sextou, 1);
  r = await rodar([raiz, '--eu', EU, '--ano', '2026', '--sem-abrir', '--saida', path.join(raiz, 'b.html'), '--vs', fig]);
  assert.equal(r.codigo, 0, r.erro);
  assert.match(readFileSync(path.join(raiz, 'b.html'), 'utf8'), /"amigo":\{"commitei":1/);
  writeFileSync(path.join(raiz, 'ruim.json'), '{"x":1}');
  r = await rodar([raiz, '--eu', EU, '--ano', '2026', '--sem-abrir', '--vs', path.join(raiz, 'ruim.json')]);
  assert.equal(r.codigo, 1);
  assert.match(r.erro, /não é uma figurinha/);
});
