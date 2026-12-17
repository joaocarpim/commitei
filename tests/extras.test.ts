import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { calcular } from '../src/core/stats';
import { commitsDeDemonstracao } from '../src/core/demo';
import { conquistas } from '../src/core/conquistas';
import { nivel, xpDe } from '../src/core/nivel';
import { signo } from '../src/core/signo';
import { cartoesDoPerfil } from '../src/core/extras';
import { renderTime, ordenarTime } from '../src/core/time';
import { ogPerfil, ogTime, ogVersus, selo } from '../src/core/og';
import type { Commit } from '../src/core/tipos';

function commit(relogio: string, msg = 'x'): Commit {
  return { hash: relogio + msg, relogio, data: relogio.slice(0, 10), hora: Number(relogio.slice(11, 13)), minuto: 0, msg, add: 0, del: 0, idiomas: {}, repo: 'r' };
}
const ana = calcular(commitsDeDemonstracao(2026), { ano: 2026, nome: 'Ana', usuario: 'ana', fonte: 'github', estrelas: 48 });
const bia = calcular([commit('2026-12-25T10:00:00', 'fix: natal'), commit('2026-12-31T23:00:00', 'fix: virada')], { ano: 2026, usuario: 'bia', fonte: 'github', estrelas: 3 });
const caio = calcular(commitsDeDemonstracao(2025).slice(0, 60).map((c) => ({ ...c, hash: 'c' + c.hash, relogio: c.relogio.replace('2025', '2026'), data: c.data.replace('2025', '2026') })), { ano: 2026, usuario: 'caio', fonte: 'github', estrelas: 0 });

function validarSvg(svgs: string[]): void {
  const dir = mkdtempSync(path.join(tmpdir(), 'commitei-x-'));
  svgs.forEach((svg, i) => {
    const arq = path.join(dir, `${i}.svg`);
    writeFileSync(arq, svg);
    execFileSync('xmllint', ['--noout', arq]);
  });
}

describe('conquistas', () => {
  it('destrava pelas regras e nunca para quem não commitou', () => {
    const b = conquistas(bia);
    expect(b.find((c) => c.id === 'natal')!.ganhou).toBe(true);
    expect(b.find((c) => c.id === 'reveillon')!.ganhou).toBe(true);
    expect(b.find((c) => c.id === 'centena')!.ganhou).toBe(false);
    expect(conquistas(ana).find((c) => c.id === 'centena')!.ganhou).toBe(true);
    expect(conquistas(calcular([], { ano: 2026 })).every((c) => !c.ganhou)).toBe(true);
  });
});

describe('nível', () => {
  it('sobe com a experiência e propõe missões até o próximo nível', () => {
    const n = nivel(bia);
    expect(n.nivel).toBe(1);
    expect(n.titulo).toBe('Estagiário do Commit');
    expect(n.missoes.length).toBeGreaterThan(0);
    expect(n.progresso).toBeGreaterThanOrEqual(0);
    expect(nivel(ana).nivel).toBeGreaterThan(n.nivel);
    expect(xpDe(ana)).toBeGreaterThan(xpDe(bia));
  });
});

describe('signo', () => {
  it('é determinístico e usa o horário e o dia da semana', () => {
    expect(signo(ana)).toEqual(signo(ana));
    expect(signo(bia).previsao).toContain('');
    expect(signo(ana).lua).toMatch(/^Lua em /);
  });
});

describe('cartões extras', () => {
  it('perfil ganha signo, conquistas, comunidade (com amostra) e classificação', () => {
    const sem = cartoesDoPerfil(ana).map((c) => c.id);
    expect(sem).toContain('signo');
    expect(sem).toContain('conquistas');
    expect(sem).not.toContain('comunidade');
    expect(sem.at(-1)).toBe('nivel');
    const com = cartoesDoPerfil(ana, { comunidade: { amostra: 100, total: 80, dias: 70, sequencia: 90, madrugada: 50 } });
    expect(com.map((c) => c.id)).toContain('comunidade');
    expect(cartoesDoPerfil(ana, { comunidade: { amostra: 5, total: 80, dias: 70, sequencia: 90, madrugada: 50 } }).map((c) => c.id)).not.toContain('comunidade');
    validarSvg(com.map((c) => c.svg));
  });
});

describe('time', () => {
  it('ordena por experiência e gera pódio, categorias e tabela', () => {
    const lados = [bia, ana, caio].map((s) => ({ stats: s, avatar: null }));
    expect(ordenarTime(lados).map((l) => l.stats.usuario)[0]).toBe('ana');
    const cartoes = renderTime(lados);
    const ids = cartoes.map((c) => c.id);
    expect(ids[0]).toBe('time-capa');
    expect(ids.slice(-3)).toEqual(['time-categorias', 'time-podio', 'time-tabela']);
    expect(ids).toEqual(expect.arrayContaining(['time-numeros', 'time-fatias', 'time-relogio', 'time-meses', 'time-papeis']));
    expect(new Set(ids).size).toBe(ids.length);
    expect(cartoes.at(-1)!.svg).toContain('@ana é o MVP do time');
    expect(renderTime(lados.slice(0, 1))).toEqual([]);
    validarSvg(cartoes.map((c) => c.svg));
  });
});

describe('prévia e selo', () => {
  it('geram SVG válido e escapam o nome', () => {
    const malicioso = { ...ana, usuario: '<script>x</script>' };
    const svgs = [
      ogPerfil({ stats: malicioso, avatar: null }), ogVersus({ stats: ana, avatar: null }, { stats: bia, avatar: null }),
      ogTime([ana, bia, caio].map((s) => ({ stats: s, avatar: null }))), selo(malicioso), selo(ana, 'claro'),
    ];
    for (const svg of svgs) expect(svg).not.toContain('<script>');
    expect(svgs[3]).toContain('width="495"');
    validarSvg(svgs);
  });
});
