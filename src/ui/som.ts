import type { Composicao } from '../core/musica';

// Sintetiza a trilha no navegador com Web Audio. Nada é baixado.

function midiParaHz(n: number): number {
  return 440 * Math.pow(2, (n - 69) / 12);
}

export function agendar(ctx: BaseAudioContext, destino: AudioNode, trilha: Composicao, inicio: number): void {
  const spb = 60 / trilha.bpm;
  const ruido = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const canal = ruido.getChannelData(0);
  for (let i = 0; i < canal.length; i++) canal[i] = Math.random() * 2 - 1;
  const filtroMelodia = ctx.createBiquadFilter();
  filtroMelodia.type = 'lowpass';
  filtroMelodia.frequency.value = trilha.perfil === 'coruja' ? 1800 : 3200;
  filtroMelodia.connect(destino);
  // Eco em colcheia pontuada, o timbre clássico de synth dos anos 80.
  const eco = ctx.createDelay(2);
  eco.delayTime.value = spb * 0.75;
  const retorno = ctx.createGain();
  retorno.gain.value = 0.32;
  const saidaEco = ctx.createGain();
  saidaEco.gain.value = 0.35;
  eco.connect(retorno).connect(eco);
  eco.connect(saidaEco).connect(destino);
  const filtroArp = ctx.createBiquadFilter();
  filtroArp.type = 'lowpass';
  filtroArp.frequency.value = 2400;
  filtroArp.Q.value = 4;
  filtroArp.connect(destino);
  filtroArp.connect(eco);
  filtroMelodia.connect(eco);
  // Acordes passam por um ganho que "respira" a cada bumbo.
  const pad = ctx.createGain();
  pad.connect(destino);

  const env = (g: GainNode, t0: number, ataque: number, pico: number, fim: number): void => {
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t0 + ataque);
    g.gain.exponentialRampToValueAtTime(0.0001, fim);
  };
  const osc = (tipo: OscillatorType, freq: number, t0: number, t1: number, ganho: number, saida: AudioNode): OscillatorNode => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = tipo;
    o.frequency.value = freq;
    env(g, t0, 0.012, ganho, t1);
    o.connect(g).connect(saida);
    o.start(t0);
    o.stop(t1 + 0.05);
    return o;
  };
  const barulho = (t0: number, dur: number, tipoFiltro: BiquadFilterType, freq: number, ganho: number): void => {
    const fonte = ctx.createBufferSource();
    fonte.buffer = ruido;
    const f = ctx.createBiquadFilter();
    f.type = tipoFiltro;
    f.frequency.value = freq;
    const g = ctx.createGain();
    env(g, t0, 0.002, ganho, t0 + dur);
    fonte.connect(f).connect(g).connect(destino);
    fonte.start(t0, Math.random() * 0.5);
    fonte.stop(t0 + dur + 0.05);
  };

  for (const ev of trilha.eventos) {
    const t0 = inicio + ev.t * spb;
    const t1 = t0 + ev.dur * spb;
    switch (ev.tipo) {
      case 'melodia': {
        const g = trilha.timbre === 'sawtooth' || trilha.timbre === 'square' ? 0.07 : 0.16;
        osc(trilha.timbre, midiParaHz(ev.nota), t0, t1 + 0.15, g * ev.vel * 2, filtroMelodia);
        break;
      }
      case 'acorde': {
        const o1 = osc('sawtooth', midiParaHz(ev.nota), t0, t1, 0.06 * ev.vel, pad);
        const o2 = osc('sawtooth', midiParaHz(ev.nota), t0, t1, 0.06 * ev.vel, pad);
        o1.detune.value = -9;
        o2.detune.value = 9;
        osc('triangle', midiParaHz(ev.nota), t0, t1, 0.14 * ev.vel, pad);
        break;
      }
      case 'arpejo':
        osc('square', midiParaHz(ev.nota), t0, t0 + Math.min(0.22, ev.dur * spb), 0.05 * ev.vel * 2, filtroArp);
        break;
      case 'palma':
        for (let k = 0; k < 3; k++) barulho(t0 + k * 0.011, 0.04 + k * 0.03, 'bandpass', 1300, 0.28 * ev.vel);
        break;
      case 'baixo':
        osc('sine', midiParaHz(ev.nota), t0, t1, 0.42 * ev.vel, destino);
        break;
      case 'bumbo': {
        pad.gain.setValueAtTime(0.35, t0);
        pad.gain.linearRampToValueAtTime(1, t0 + spb * 0.6);
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.frequency.setValueAtTime(150, t0);
        o.frequency.exponentialRampToValueAtTime(42, t0 + 0.14);
        env(g, t0, 0.003, 0.9 * ev.vel, t0 + 0.38);
        o.connect(g).connect(destino);
        o.start(t0);
        o.stop(t0 + 0.45);
        break;
      }
      case 'caixa':
        barulho(t0, 0.17, 'bandpass', 1900, 0.38 * ev.vel);
        osc('triangle', 190, t0, t0 + 0.09, 0.15 * ev.vel, destino);
        break;
      case 'chimbal':
        barulho(t0, 0.05, 'highpass', 7500, 0.2 * ev.vel);
        break;
    }
  }
}

export function cadeiaMestre(ctx: BaseAudioContext, saida: AudioNode = ctx.destination): AudioNode {
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.ratio.value = 4;
  const ganho = ctx.createGain();
  ganho.gain.value = 0.75;
  comp.connect(ganho).connect(saida);
  return comp;
}

export class Tocador {
  private ctx: AudioContext | null = null;
  private proxima = 0;
  private timer = 0;
  private inicio = 0;
  private mestre: AudioNode | null = null;
  private analisador: AnalyserNode | null = null;
  private amostras: Uint8Array<ArrayBuffer> = new Uint8Array(new ArrayBuffer(0));

  constructor(private trilha: Composicao) {}

  trocar(trilha: Composicao): void {
    this.parar();
    this.trilha = trilha;
  }

  get tocando(): boolean {
    return this.ctx !== null && this.ctx.state === 'running';
  }

  async tocar(): Promise<void> {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) throw new Error('Seu navegador não toca áudio gerado.');
      const ctx = new Ctx();
      this.ctx = ctx;
      const mestre = cadeiaMestre(ctx);
      this.analisador = ctx.createAnalyser();
      this.analisador.fftSize = 256;
      this.amostras = new Uint8Array(new ArrayBuffer(this.analisador.frequencyBinCount));
      (mestre as DynamicsCompressorNode).connect(this.analisador);
      this.mestre = mestre;
      this.proxima = ctx.currentTime + 0.12;
      this.inicio = this.proxima;
      const encher = (): void => {
        if (!this.ctx || !this.mestre) return;
        while (this.proxima < this.ctx.currentTime + 3) {
          agendar(this.ctx, this.mestre, this.trilha, this.proxima);
          this.proxima += this.trilha.segundos;
        }
      };
      encher();
      this.timer = window.setInterval(encher, 1000);
    }
    await this.ctx.resume();
  }

  /** Energia dos graves agora, de 0 a 1, para as animações seguirem a batida. */
  energia(): number {
    if (!this.analisador || !this.ctx || this.ctx.state !== 'running') return 0;
    this.analisador.getByteFrequencyData(this.amostras);
    let soma = 0;
    for (let i = 1; i < 6; i++) soma += this.amostras[i];
    return Math.min(1, soma / (5 * 255));
  }

  /** Em que compasso (mês) a música está, de 0 a 11. */
  compasso(): number {
    if (!this.ctx || this.ctx.state !== 'running') return -1;
    const decorrido = Math.max(0, this.ctx.currentTime - this.inicio) % this.trilha.segundos;
    return Math.floor(decorrido / (this.trilha.segundos / 12));
  }

  pausar(): void {
    void this.ctx?.suspend();
  }

  parar(): void {
    if (!this.ctx) return;
    clearInterval(this.timer);
    void this.ctx.close();
    this.ctx = null;
  }
}

export function paraWav(buffer: AudioBuffer): Blob {
  const canais = buffer.numberOfChannels;
  const n = buffer.length;
  const dv = new DataView(new ArrayBuffer(44 + n * canais * 2));
  const str = (o: number, s: string): void => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); dv.setUint32(4, 36 + n * canais * 2, true); str(8, 'WAVE'); str(12, 'fmt ');
  dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, canais, true);
  dv.setUint32(24, buffer.sampleRate, true); dv.setUint32(28, buffer.sampleRate * canais * 2, true);
  dv.setUint16(32, canais * 2, true); dv.setUint16(34, 16, true); str(36, 'data'); dv.setUint32(40, n * canais * 2, true);
  const cs: Float32Array[] = [];
  for (let c = 0; c < canais; c++) cs.push(buffer.getChannelData(c));
  let o = 44;
  for (let i = 0; i < n; i++) {
    for (let c = 0; c < canais; c++) {
      const v = Math.max(-1, Math.min(1, cs[c][i]));
      dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([dv], { type: 'audio/wav' });
}

export async function gerarWav(trilha: Composicao): Promise<Blob> {
  const Off = window.OfflineAudioContext;
  if (!Off) throw new Error('Seu navegador não consegue gravar o áudio.');
  const taxa = 44100;
  const ctx = new Off(2, Math.ceil((trilha.segundos + 1.5) * taxa), taxa);
  agendar(ctx, cadeiaMestre(ctx), trilha, 0.05);
  return paraWav(await ctx.startRendering());
}
