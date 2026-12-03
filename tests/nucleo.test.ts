import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { calcular, pontuarDesespero, tipoDoCommit } from '../src/core/stats';
import { feriados } from '../src/core/feriados';
import { comporTrilha } from '../src/core/musica';
import { renderCartoes, resumoDe } from '../src/core/render';
import { commitsDeDemonstracao } from '../src/core/demo';
import type { Commit } from '../src/core/tipos';

function commit(relogio: string, msg = 'x', add = 0, extra: Partial<Commit> = {}): Commit {
  return { hash: relogio + msg + Math.random(), relogio, data: relogio.slice(0, 10), hora: Number(relogio.slice(11, 13)), minuto: Number(relogio.slice(14, 16)), msg, add, del: 0, idiomas: {}, repo: 'r', ...extra };
}

describe('estatísticas', () => {
  const s = calcular([
    commit('2026-03-05T23:41:12', 'feat: login', 5),
    commit('2026-03-06T00:10:00', 'fix: ajuste no login', 2),
    commit('2026-03-07T10:00:00', 'wip'),
    commit('2026-03-20T09:00:00', 'Corrigindo de novo!!!'),
    commit('2026-03-20T09:30:00', 'corrigindo de novo!!!'),
    commit('2026-03-20T22:00:00', 'ajuste'),
    commit('2026-04-01T23:30:00', 'tarde em Tóquio'),
  ], { ano: 2026, nome: 'Eu' });

  it('conta dias, horários, sequência, pausa e dia mais cheio', () => {
    expect(s.total).toBe(7);
    expect(s.dias).toBe(5);
    expect(s.horas[23]).toBe(2);
    expect(s.madrugada).toBe(1);
    expect(s.sequencia).toEqual({ dias: 3, inicio: '2026-03-05', fim: '2026-03-07' });
    expect(s.pausa).toEqual({ dias: 12, de: '2026-03-08', ate: '2026-03-19' });
    expect(s.diaInsano).toMatchObject({ data: '2026-03-20', commits: 3, primeiro: '09:00', ultimo: '22:00' });
    expect(s.contagens).toMatchObject({ fix: 1, ajuste: 2, wip: 1 });
  });

  it('sabe quando as linhas são conhecidas', () => {
    expect(s.linhasConhecidas).toBe(true);
    const semLinhas = calcular([commit('2026-05-01T10:00:00')], { ano: 2026, fonte: 'github' });
    expect(semLinhas.linhasConhecidas).toBe(false);
    expect(semLinhas.maiorCommit).toBeNull();
  });

  it('não quebra sem commits', () => {
    const vazio = calcular([], { ano: 2026 });
    expect(vazio.total).toBe(0);
    expect(vazio.diaInsano).toBeNull();
    expect(renderCartoes(vazio)).toEqual([]);
  });

  it('pontua desespero', () => {
    expect(pontuarDesespero('agora vai!!!', 14, 0)).toBeGreaterThanOrEqual(7);
    expect(pontuarDesespero('de novo', 3, 2)).toBeGreaterThanOrEqual(9);
    expect(pontuarDesespero('feat: nova tela de cadastro', 14, 0)).toBeLessThan(3);
  });

  it('classifica criou, corrigiu e ajustou', () => {
    expect(tipoDoCommit('fix: login')).toBe('corrigiu');
    expect(tipoDoCommit('corrige validação')).toBe('corrigiu');
    expect(tipoDoCommit('feat: tela nova')).toBe('criou');
    expect(tipoDoCommit('adiciona filtro')).toBe('criou');
    expect(tipoDoCommit('refactor: serviço')).toBe('ajustou');
    expect(tipoDoCommit('wip')).toBe('outros');
  });

  it('deploy na sexta e feriados', () => {
    const r = calcular([
      commit('2026-03-06T15:59:00'), commit('2026-03-06T16:00:00'), commit('2026-03-13T22:30:00'),
      commit('2026-04-21T10:00:00'), commit('2026-03-07T22:30:00'),
    ], { ano: 2026 });
    expect(r.sextou).toBe(2);
    expect(r.sextaMaisTarde).toEqual({ data: '2026-03-13', hora: '22:30' });
    expect(r.feriados).toEqual([{ nome: 'Tiradentes', n: 1 }]);
  });
});

describe('feriados', () => {
  it('acerta as datas móveis', () => {
    const f = feriados(2026);
    expect(f.get('2026-02-16')).toBe('Carnaval');
    expect(f.get('2026-04-03')).toBe('Sexta-feira Santa');
    expect(f.get('2026-06-04')).toBe('Corpus Christi');
    expect(f.get('2026-11-20')).toBe('Consciência Negra');
    expect(feriados(2023).get('2023-11-20')).toBeUndefined();
    expect(feriados(2025).get('2025-03-04')).toBe('Carnaval');
  });
});

describe('trilha', () => {
  const s = calcular(commitsDeDemonstracao(2026), { ano: 2026 });
  const a = comporTrilha(s);
  it('é determinística e segue os meses', () => {
    expect(comporTrilha(s)).toEqual(a);
    expect(a.batidas).toBe(48);
    expect(a.nome).toBe('synthwave de madrugada');
    expect(a.bpm).toBeGreaterThanOrEqual(100);
    expect(a.eventos.some((e) => e.tipo === 'arpejo')).toBe(true);
    expect(a.eventos.filter((e) => e.tipo === 'bumbo' && e.t < 4)).toHaveLength(4);
    const dezembro = a.eventos.filter((e) => e.t >= 44);
    expect(dezembro.length).toBeGreaterThan(0);
    expect(dezembro.every((e) => e.tipo === 'acorde')).toBe(true);
    const pico = s.meses.indexOf(Math.max(...s.meses));
    expect(a.eventos.filter((e) => e.tipo === 'melodia' && e.t >= pico * 4 && e.t < pico * 4 + 4)).toHaveLength(8);
  });
  it('muda com outros dados', () => {
    const b = comporTrilha(calcular([commit('2026-05-05T08:00:00'), commit('2026-05-06T07:00:00')], { ano: 2026 }));
    expect(b.eventos).not.toEqual(a.eventos);
  });
});

describe('cartões', () => {
  const s = calcular(commitsDeDemonstracao(2026), { ano: 2026, nome: 'Ana', usuario: 'ana', estrelas: 10 });
  it('13 no exemplo, versus quando há rival', () => {
    expect(renderCartoes(s)).toHaveLength(13);
    expect(renderCartoes(s, { mensagem: -1 })).toHaveLength(12);
    const rival = { ...resumoDe(s), usuario: '<i>dan</i>', nome: 'Dan', total: 3 };
    const comRival = renderCartoes(s, { rival });
    expect(comRival).toHaveLength(14);
    expect(comRival[13].id).toBe('versus');
    expect(comRival[13].svg).not.toContain('<i>');
  });

  it('escapa mensagens maliciosas e gera SVG válido', () => {
    const commits = commitsDeDemonstracao(2026).slice(0, 40);
    commits[0] = { ...commits[0], msg: '</text><script>alert(1)</script> agora vai!!!', hora: 3 };
    const r = calcular(commits, { ano: 2026, nome: '<b>Eu</b>' });
    const dir = mkdtempSync(path.join(tmpdir(), 'commitei-'));
    for (const c of renderCartoes(r, { nome: '<b>Eu</b>' })) {
      expect(c.svg).not.toContain('<script');
      expect(c.svg).not.toContain('<b>');
      const arq = path.join(dir, `${c.id}.svg`);
      writeFileSync(arq, c.svg);
      execFileSync('xmllint', ['--noout', arq]);
    }
  });

  it('linguagens mudam a legenda quando não há linhas', () => {
    const g = calcular([commit('2026-05-01T10:00:00', 'x', 0, { idiomas: { TypeScript: 1 } })], { ano: 2026, fonte: 'github' });
    const ling = renderCartoes(g).find((c) => c.id === 'linguagens')!;
    expect(ling.svg).toContain('em commits, pela linguagem de cada repositório');
  });
});
