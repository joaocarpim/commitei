import type { Composicao } from '../core/musica';
import { agendar, cadeiaMestre } from './som';
import { ALTURA, LARGURA, type Cena } from './final';

// Grava a história em vídeo: cada cartão entra e sai, depois a cena final, com a trilha por baixo.
// Tudo acontece no navegador, em tempo real.

export interface Video {
  blob: Blob;
  extensao: 'mp4' | 'webm';
}

const POR_CARTAO = 2600;
const FOLGA_FINAL = 1800;

export function formatoDeVideo(): { tipo: string; extensao: Video['extensao'] } | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const opcoes: [string, Video['extensao']][] = [
    // H.264 primeiro: é o que LinkedIn, Instagram e WhatsApp aceitam sem reclamar.
    ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'mp4'],
    ['video/mp4;codecs=avc1,mp4a.40.2', 'mp4'],
    ['video/mp4;codecs=avc1,opus', 'mp4'],
    ['video/mp4', 'mp4'],
    ['video/webm;codecs=vp9,opus', 'webm'],
    ['video/webm;codecs=vp8,opus', 'webm'],
    ['video/webm', 'webm'],
  ];
  for (const [tipo, extensao] of opcoes) if (MediaRecorder.isTypeSupported(tipo)) return { tipo, extensao };
  return null;
}

export function duracaoDoVideo(cartoes: number, cena: Cena): number {
  return cartoes * POR_CARTAO + cena.duracao + FOLGA_FINAL;
}

const suave = (p: number): number => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);

export function desenharQuadro(g: CanvasRenderingContext2D, imagens: HTMLImageElement[], cena: Cena, t: number): void {
  const fimCartoes = imagens.length * POR_CARTAO;
  if (t >= fimCartoes) {
    cena.desenhar(g, t - fimCartoes);
    return;
  }
  const i = Math.floor(t / POR_CARTAO);
  const local = t - i * POR_CARTAO;
  g.fillStyle = '#0E0E24';
  g.fillRect(0, 0, LARGURA, ALTURA);
  const entra = suave(Math.min(1, local / 450));
  const sai = suave(Math.max(0, (local - (POR_CARTAO - 380)) / 380));
  g.save();
  g.translate(LARGURA / 2 - sai * LARGURA * 0.9, ALTURA / 2 + (1 - entra) * 120);
  const escala = 0.88 + entra * 0.12 + (local / POR_CARTAO) * 0.03;
  g.rotate((1 - entra) * 0.06 - sai * 0.08);
  g.scale(escala, escala);
  g.globalAlpha = Math.min(1, entra * 1.4) * (1 - sai * 0.6);
  g.drawImage(imagens[i], -LARGURA / 2, -ALTURA / 2, LARGURA, ALTURA);
  g.restore();
}

export async function gravarVideo(imagens: HTMLImageElement[], cena: Cena, trilha: Composicao, aoProgresso: (p: number) => void, sinal?: AbortSignal): Promise<Video> {
  const formato = formatoDeVideo();
  if (!formato) throw new Error('Seu navegador não grava vídeo. Tente no Chrome, no Edge ou no Firefox.');
  const canvas = document.createElement('canvas');
  canvas.width = LARGURA;
  canvas.height = ALTURA;
  const g = canvas.getContext('2d');
  if (!g) throw new Error('Não consegui preparar o vídeo.');
  const imagem = canvas.captureStream(30);

  const audio = new AudioContext();
  const destino = audio.createMediaStreamDestination();
  // Abaixa a música no fim para o vídeo não acabar seco.
  const fade = audio.createGain();
  fade.connect(destino);
  const mestre = cadeiaMestre(audio, fade);
  const duracao = duracaoDoVideo(imagens.length, cena);
  const inicioAudio = audio.currentTime + 0.15;
  const fim = inicioAudio + duracao / 1000;
  fade.gain.setValueAtTime(1, fim - 1.6);
  fade.gain.linearRampToValueAtTime(0, fim);
  for (let k = 0; k * trilha.segundos * 1000 < duracao + 2000; k++) agendar(audio, mestre, trilha, inicioAudio + k * trilha.segundos);
  const fluxo = new MediaStream([...imagem.getVideoTracks(), ...destino.stream.getAudioTracks()]);
  const gravador = new MediaRecorder(fluxo, { mimeType: formato.tipo, videoBitsPerSecond: 6_000_000 });
  const partes: Blob[] = [];
  gravador.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
  const pronto = new Promise<void>((ok) => { gravador.onstop = () => ok(); });

  desenharQuadro(g, imagens, cena, 0);
  await new Promise((r) => setTimeout(r, 150));
  gravador.start(500);
  const inicio = performance.now();
  await new Promise<void>((ok, falha) => {
    const quadro = (): void => {
      if (sinal?.aborted) { falha(new DOMException('Cancelado', 'AbortError')); return; }
      const t = performance.now() - inicio;
      desenharQuadro(g, imagens, cena, Math.min(t, duracao));
      aoProgresso(Math.min(1, t / duracao));
      if (t >= duracao) ok();
      else requestAnimationFrame(quadro);
    };
    requestAnimationFrame(quadro);
  }).finally(() => {
    if (gravador.state !== 'inactive') gravador.stop();
    imagem.getTracks().forEach((tr) => tr.stop());
    fade.disconnect();
    void audio.close();
  });
  await pronto;
  return { blob: new Blob(partes, { type: formato.tipo.split(';')[0] }), extensao: formato.extensao };
}
