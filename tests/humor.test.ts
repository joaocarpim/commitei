import { describe, expect, it } from 'vitest';
import { reacaoDoFinal, reacoes } from '../src/core/humor';
import { mascoteSvg } from '../src/ui/mascote';
import { cartoesDoPerfil } from '../src/core/extras';
import { renderVersus } from '../src/core/versus';
import { calcular } from '../src/core/stats';
import { commitsDeDemonstracao, projetosDeDemonstracao } from '../src/core/demo';

const s = calcular(commitsDeDemonstracao(2026), { ano: 2026, nome: 'Ana', usuario: 'ana', fonte: 'demo', estrelas: 48 });
s.projetos = projetosDeDemonstracao();

describe('estrela que reage', () => {
  it('tem uma reação para cada cartão do perfil e do duelo', () => {
    const perfil = cartoesDoPerfil(s);
    const rp = reacoes(perfil, { tipo: 'perfil', stats: s });
    expect(rp).toHaveLength(perfil.length);
    expect(rp.every((x) => x.fala.length > 0 && x.fala.length <= 32)).toBe(true);
    expect(rp[perfil.findIndex((c) => c.id === 'canteiro')].humor).toBe('chorando');
    const vs = renderVersus({ stats: s, avatar: null }, { stats: { ...s, total: s.total * 4, usuario: 'bia' }, avatar: null });
    const rv = reacoes(vs, { tipo: 'versus', a: s, b: { ...s, total: s.total * 4 } });
    expect(rv[vs.findIndex((c) => c.id === 'vs-commits')].humor).toBe('lendario');
    expect(reacaoDoFinal({ tipo: 'time', membros: [s, s] }).humor).toBe('lendario');
  });

  it('desenha as seis expressões em SVG válido', () => {
    for (const h of ['chorando', 'triste', 'raiva', 'feliz', 'muito-feliz', 'lendario'] as const) {
      const svg = mascoteSvg(h, 't');
      expect(svg.startsWith('<svg')).toBe(true);
      expect(svg).toContain(`m-${h}`);
    }
    expect(mascoteSvg('lendario', 't')).toContain('m-carro');
  });
});

describe('voz da estrela', () => {
  it('toca um som diferente para cada expressão sem quebrar quando não há áudio', async () => {
    const { tocarHumor } = await import('../src/ui/vozes');
    const tipos: string[] = [];
    class Param { value = 0; setValueAtTime() {} exponentialRampToValueAtTime() {} }
    class No { gain = new Param(); frequency = new Param(); Q = new Param(); type = ''; buffer: unknown = null; connect(x: unknown) { return x; } start() {} stop() {} }
    class Ctx {
      currentTime = 0; sampleRate = 8000; state = 'running'; destination = new No();
      createGain() { return new No(); } createDynamicsCompressor() { return new No(); } createBiquadFilter() { return new No(); }
      createBufferSource() { return new No(); } createBuffer(_: number, n: number) { return { getChannelData: () => new Float32Array(n) }; }
      createOscillator() { const o = new No(); return new Proxy(o, { set(t, k, v) { if (k === 'type') tipos.push(String(v)); (t as unknown as Record<string, unknown>)[k as string] = v; return true; } }); }
      resume() {}
    }
    (globalThis as unknown as { window: unknown }).window = { AudioContext: Ctx };
    const porHumor: Record<string, string> = {};
    for (const h of ['chorando', 'triste', 'raiva', 'feliz', 'muito-feliz', 'lendario'] as const) {
      tipos.length = 0;
      tocarHumor(h);
      porHumor[h] = tipos.join(',');
    }
    expect(new Set(Object.values(porHumor)).size).toBe(6);
    delete (globalThis as unknown as { window?: unknown }).window;
  });
});
