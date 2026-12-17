import type { Humor } from '../core/humor';

// A voz da estrela: um som curto para cada expressão, sintetizado na hora (sem arquivos de áudio).

let ctx: AudioContext | null = null;
let saida: GainNode | null = null;

function contexto(): { c: AudioContext; out: GainNode } | null {
  try {
    if (!ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      ctx = new Ctx();
      saida = ctx.createGain();
      saida.gain.value = 0.32;
      const comp = ctx.createDynamicsCompressor();
      saida.connect(comp).connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return { c: ctx, out: saida! };
  } catch {
    return null;
  }
}

// Uma nota com envelope: ataque rápido e caída suave.
interface Nota { tipo?: OscillatorType; de?: number; para?: number; ini?: number; dur?: number; vol?: number; vibrato?: number }
function nota(c: AudioContext, out: AudioNode, n: Nota): void {
  const { tipo = 'triangle', de = 440, ini = 0, dur = 0.2, vol = 0.5, vibrato = 0 } = n;
  const para = n.para ?? de;
  const t0 = c.currentTime + ini;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(de, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(30, para), t0 + dur);
  if (vibrato) {
    const lfo = c.createOscillator();
    const prof = c.createGain();
    lfo.frequency.value = 7;
    prof.gain.value = vibrato;
    lfo.connect(prof).connect(o.frequency);
    lfo.start(t0);
    lfo.stop(t0 + dur + 0.05);
  }
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(out);
  o.start(t0);
  o.stop(t0 + dur + 0.05);
}

// Ruído filtrado: vento, vapor e o "zum" do carro.
function ruido(c: AudioContext, out: AudioNode, { ini = 0, dur = 0.4, de = 400, para = 2400, vol = 0.25, q = 1.2 }): void {
  const t0 = c.currentTime + ini;
  const buf = c.createBuffer(1, Math.ceil(c.sampleRate * dur), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const fonte = c.createBufferSource();
  fonte.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'bandpass';
  f.Q.value = q;
  f.frequency.setValueAtTime(de, t0);
  f.frequency.exponentialRampToValueAtTime(para, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + dur * 0.3);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  fonte.connect(f).connect(g).connect(out);
  fonte.start(t0);
}

const SONS: Record<Humor, (c: AudioContext, out: AudioNode) => void> = {
  // Buáá: duas notas que descem, tremidas.
  chorando: (c, out) => {
    nota(c, out, { tipo: 'sawtooth', de: 620, para: 420, dur: 0.42, vol: 0.18, vibrato: 18 });
    nota(c, out, { tipo: 'sawtooth', de: 540, para: 300, ini: 0.42, dur: 0.6, vol: 0.18, vibrato: 22 });
  },
  // Óóun: duas notas em tom menor, descendo.
  triste: (c, out) => {
    nota(c, out, { tipo: 'sine', de: 392, ini: 0, dur: 0.28, vol: 0.4 });
    nota(c, out, { tipo: 'sine', de: 311, para: 290, ini: 0.24, dur: 0.5, vol: 0.4 });
  },
  // Rosnado: grave, áspero e com vapor saindo.
  raiva: (c, out) => {
    nota(c, out, { tipo: 'square', de: 90, para: 140, dur: 0.38, vol: 0.2, vibrato: 30 });
    nota(c, out, { tipo: 'sawtooth', de: 70, para: 110, dur: 0.38, vol: 0.18 });
    ruido(c, out, { ini: 0.28, dur: 0.35, de: 1800, para: 5000, vol: 0.12, q: 0.7 });
  },
  // Plim-plim: duas notas que sobem.
  feliz: (c, out) => {
    nota(c, out, { tipo: 'triangle', de: 660, dur: 0.14, vol: 0.45 });
    nota(c, out, { tipo: 'triangle', de: 880, ini: 0.11, dur: 0.22, vol: 0.45 });
  },
  // Arpejo com brilho.
  'muito-feliz': (c, out) => {
    [523, 659, 784, 1047].forEach((f, i) => nota(c, out, { tipo: 'triangle', de: f, ini: i * 0.075, dur: 0.24, vol: 0.4 }));
    nota(c, out, { tipo: 'sine', de: 2093, ini: 0.3, dur: 0.35, vol: 0.18 });
  },
  // Bi-bi, o carro passando e um acorde de vitória.
  lendario: (c, out) => {
    nota(c, out, { tipo: 'square', de: 466, dur: 0.12, vol: 0.18 });
    nota(c, out, { tipo: 'square', de: 466, ini: 0.16, dur: 0.16, vol: 0.18 });
    ruido(c, out, { ini: 0.2, dur: 0.55, de: 300, para: 3200, vol: 0.22 });
    [392, 494, 587, 784].forEach((f) => nota(c, out, { tipo: 'triangle', de: f, ini: 0.5, dur: 0.6, vol: 0.22 }));
  },
};

export function tocarHumor(humor: Humor): void {
  const a = contexto();
  if (!a) return;
  try { SONS[humor](a.c, a.out); } catch { /* sem áudio: segue em silêncio */ }
}
