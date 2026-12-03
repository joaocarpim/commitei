import { test } from 'node:test';
import assert from 'node:assert/strict';
import { feriados } from '../src/feriados.js';
import { comporTrilha } from '../src/musica.js';
import { calcular, tipoDoCommit } from '../src/stats.js';
import { commitsDeDemonstracao } from '../src/demo.js';

function commit(relogio, msg = 'x', add = 1) {
  return { hash: relogio + msg, relogio, data: relogio.slice(0, 10), hora: Number(relogio.slice(11, 13)), minuto: 0, msg, add, del: 0, idiomas: {}, repo: 'r' };
}

test('feriados de 2026: datas móveis certas', () => {
  const f = feriados(2026);
  assert.equal(f.get('2026-02-16'), 'Carnaval');
  assert.equal(f.get('2026-02-17'), 'Carnaval');
  assert.equal(f.get('2026-04-03'), 'Sexta-feira Santa');
  assert.equal(f.get('2026-06-04'), 'Corpus Christi');
  assert.equal(f.get('2026-11-20'), 'Consciência Negra');
  assert.equal(feriados(2023).get('2023-11-20'), undefined);
  assert.equal(feriados(2025).get('2025-03-04'), 'Carnaval');
});

test('deploy na sexta, feriado e maior commit', () => {
  const s = calcular([
    commit('2026-03-06T15:59:00', 'antes das 16h'),
    commit('2026-03-06T16:00:00', 'sexta 16h'),
    commit('2026-03-13T22:30:00', 'sexta tarde', 300),
    commit('2026-04-21T10:00:00', 'no tiradentes'),
    commit('2026-03-07T22:30:00', 'sábado'),
  ], { ano: 2026 });
  assert.equal(s.sextou, 2);
  assert.deepEqual(s.sextaMaisTarde, { data: '2026-03-13', hora: '22:30' });
  assert.equal(s.feriadoTotal, 1);
  assert.deepEqual(s.feriados, [{ nome: 'Tiradentes', n: 1 }]);
  assert.deepEqual(s.maiorCommit, { linhas: 300, data: '2026-03-13' });
});

test('tipo do commit em português e no padrão feat/fix', () => {
  assert.equal(tipoDoCommit('fix: login'), 'corrigiu');
  assert.equal(tipoDoCommit('corrige validação'), 'corrigiu');
  assert.equal(tipoDoCommit('feat: tela nova'), 'criou');
  assert.equal(tipoDoCommit('adiciona filtro'), 'criou');
  assert.equal(tipoDoCommit('ajuste de margem'), 'ajustou');
  assert.equal(tipoDoCommit('refactor: serviço'), 'ajustou');
  assert.equal(tipoDoCommit('wip'), 'outros');
});

test('trilha: determinística, muda com os dados e respeita o mês parado', () => {
  const s = calcular(commitsDeDemonstracao(2026), { ano: 2026 });
  const a = comporTrilha(s);
  assert.deepEqual(a, comporTrilha(s));
  assert.equal(a.batidas, 48);
  assert.equal(a.nome, 'lo-fi de madrugada');
  for (const ev of a.eventos) assert.ok(ev.t >= 0 && ev.t < 48, 'dentro dos 12 compassos');
  // Dezembro do exemplo não tem commits: só acorde, sem melodia nem bateria.
  const dez = a.eventos.filter((e) => e.t >= 44);
  assert.ok(dez.length > 0 && dez.every((e) => e.tipo === 'acorde'));
  // Mais commits no mês = mais notas.
  const notas = (m) => a.eventos.filter((e) => e.tipo === 'melodia' && e.t >= m * 4 && e.t < m * 4 + 4).length;
  const pico = s.meses.indexOf(Math.max(...s.meses));
  assert.equal(notas(pico), 8);

  const outro = calcular([commit('2026-05-05T08:00:00', 'feat: a'), commit('2026-05-06T07:00:00', 'feat: b')], { ano: 2026 });
  const b = comporTrilha(outro);
  assert.notDeepEqual(a.eventos, b.eventos);
  assert.notEqual(a.nome + a.bpm, b.nome + b.bpm);
});
