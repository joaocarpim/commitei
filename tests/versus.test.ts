import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { calcular } from '../src/core/stats';
import { commitsDeDemonstracao } from '../src/core/demo';
import { placar, renderVersus } from '../src/core/versus';
import type { Commit } from '../src/core/tipos';

function commit(relogio: string): Commit {
  return { hash: relogio, relogio, data: relogio.slice(0, 10), hora: Number(relogio.slice(11, 13)), minuto: 0, msg: 'x', add: 0, del: 0, idiomas: {}, repo: 'r' };
}

const forte = calcular(commitsDeDemonstracao(2026), { ano: 2026, usuario: 'ana', fonte: 'github', estrelas: 40 });
const fraco = calcular([commit('2026-03-06T18:00:00'), commit('2026-03-07T10:00:00')], { ano: 2026, usuario: 'dan', fonte: 'github', estrelas: 2 });
const FOTO = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

describe('versus', () => {
  it('placar conta categorias e acha o vencedor', () => {
    const p = placar(forte, fraco);
    expect(p.categorias.map((c) => c.rotulo)).toContain('Estrelas');
    expect(p.vencedor).toBe('a');
    expect(p.pontosA).toBeGreaterThan(p.pontosB);
    expect(placar(fraco, fraco).vencedor).toBeNull();
  });

  it('gera a série de cartões com a foto dos dois', () => {
    const cartoes = renderVersus({ stats: forte, avatar: FOTO }, { stats: fraco, avatar: null });
    expect(cartoes.map((c) => c.id)).toEqual(['vs-capa', 'vs-commits', 'vs-dias', 'vs-sequencia', 'vs-horario', 'vs-sextou', 'vs-estrelas', 'vs-estilo', 'vs-resultado']);
    expect(cartoes[0].svg).toContain(FOTO);
    expect(cartoes[0].svg).toContain('>DA<'); // iniciais de quem não tem foto
    expect(cartoes.at(-1)!.svg).toContain('@ana levou o ano');
  });

  it('recusa foto que não é imagem em base64 e gera SVG válido', () => {
    const ruim = 'javascript:alert(1)" onload="x';
    const cartoes = renderVersus({ stats: forte, avatar: ruim }, { stats: { ...fraco, usuario: '<b>dan</b>' }, avatar: FOTO });
    const dir = mkdtempSync(path.join(tmpdir(), 'commitei-vs-'));
    for (const c of cartoes) {
      expect(c.svg).not.toContain('javascript:');
      expect(c.svg).not.toContain('<b>');
      const arq = path.join(dir, `${c.id}.svg`);
      writeFileSync(arq, c.svg);
      execFileSync('xmllint', ['--noout', arq]);
    }
  });

  it('sem estrelas de um lado, o cartão de estrelas sai', () => {
    const cartoes = renderVersus({ stats: forte, avatar: null }, { stats: { ...fraco, estrelas: null }, avatar: null });
    expect(cartoes.some((c) => c.id === 'vs-estrelas')).toBe(false);
  });
});
