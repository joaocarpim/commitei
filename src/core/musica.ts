// Compõe a trilha do seu ano a partir das estatísticas. Função pura: mesmos dados, mesma música.
// Cada compasso é um mês. As notas da melodia são os commits daquele mês, e a altura de
// cada nota vem do horário em que você costuma commitar. Mês sem commit fica só com o acorde.

import type { Stats } from './tipos';

interface Trilha { nome: string; tom: string; raiz: number; escala: number[]; acordes: number[][]; bpm: [number, number]; timbre: OscillatorType }

export interface EventoMusical { tipo: 'acorde' | 'baixo' | 'bumbo' | 'caixa' | 'palma' | 'chimbal' | 'arpejo' | 'melodia'; t: number; dur: number; nota: number; vel: number }

export interface Composicao { perfil: string; nome: string; tom: string; bpm: number; timbre: OscillatorType; batidas: number; segundos: number; eventos: EventoMusical[] }

// Progressões de pop nostálgico (I–V–vi–IV e parentes), no clima de retrospectiva.
const MAIOR = [[0, 4, 7], [7, 11, 14], [9, 12, 16], [5, 9, 12]];
const MENOR = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5]];
const TRILHAS: Record<string, Trilha> = {
  coruja: { nome: 'synthwave de madrugada', tom: 'lá menor', raiz: 57, escala: [0, 3, 5, 7, 10], acordes: MENOR, bpm: [100, 110], timbre: 'triangle' },
  madrugador: { nome: 'manhã de café passado', tom: 'dó maior', raiz: 60, escala: [0, 2, 4, 7, 9], acordes: MAIOR, bpm: [114, 122], timbre: 'square' },
  plantonista: { nome: 'plantão de domingo', tom: 'ré menor', raiz: 62, escala: [0, 2, 3, 7, 9], acordes: MENOR, bpm: [108, 116], timbre: 'triangle' },
  maratonista: { nome: 'sprint sem fim', tom: 'mi maior', raiz: 64, escala: [0, 2, 4, 7, 9], acordes: MAIOR, bpm: [122, 128], timbre: 'square' },
  faxineiro: { nome: 'refatoração com groove', tom: 'sol menor', raiz: 55, escala: [0, 3, 5, 7, 10], acordes: MENOR, bpm: [104, 112], timbre: 'triangle' },
  rajada: { nome: 'deploy em rajada', tom: 'si menor', raiz: 59, escala: [0, 3, 5, 7, 10], acordes: MENOR, bpm: [124, 132], timbre: 'sawtooth' },
  expediente: { nome: 'das nove às seis', tom: 'fá maior', raiz: 65, escala: [0, 2, 4, 7, 9], acordes: MAIOR, bpm: [110, 118], timbre: 'triangle' },
  constante: { nome: 'ritmo de cruzeiro', tom: 'sol maior', raiz: 55, escala: [0, 2, 4, 7, 9], acordes: MAIOR, bpm: [106, 116], timbre: 'triangle' },
};

function geradorTrilha(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function sortearHora(horas: number[], r: () => number): number {
  const total = horas.reduce((a, b) => a + b, 0);
  if (!total) return 12;
  let x = r() * total;
  for (let h = 0; h < 24; h++) {
    x -= horas[h];
    if (x <= 0) return h;
  }
  return 23;
}

export function comporTrilha(s: Pick<Stats, 'persona' | 'mediaPorDiaAtivo' | 'total' | 'dias' | 'horaCampea' | 'meses' | 'horas'>): Composicao {
  const perfil = (s.persona && s.persona.id) || 'constante';
  const trilha = TRILHAS[perfil] || TRILHAS.constante;
  const ritmo = Math.min(1, (s.mediaPorDiaAtivo || 0) / 6);
  const bpm = Math.round(trilha.bpm[0] + (trilha.bpm[1] - trilha.bpm[0]) * ritmo);
  const r = geradorTrilha((s.total || 1) * 2654435761 + (s.dias || 0) * 40503 + (s.horaCampea || 0));
  const meses = s.meses || Array(12).fill(0);
  const maxMes = Math.max(1, ...meses);
  const horas = s.horas || Array(24).fill(0);
  const eventos: EventoMusical[] = [];
  const add = (tipo: EventoMusical['tipo'], t: number, dur: number, nota: number, vel: number): number => eventos.push({ tipo, t: Math.round(t * 1000) / 1000, dur, nota, vel: Math.round(vel * 100) / 100 });

  for (let m = 0; m < 12; m++) {
    const base = m * 4;
    const acorde = trilha.acordes[m % trilha.acordes.length];
    const intensidade = meses[m] / maxMes;
    // Acorde de fundo em todos os meses: o silêncio de um mês parado ainda tem harmonia.
    for (const intervalo of acorde) add('acorde', base, 4, trilha.raiz + intervalo - 12, 0.18 + intensidade * 0.1);
    if (!meses[m]) continue;

    // Baixo pulsando em colcheias, alternando a oitava.
    for (let k = 0; k < 8; k++) add('baixo', base + k * 0.5, 0.4, trilha.raiz + acorde[0] - 24 + (k % 2 ? 12 : 0), k % 2 ? 0.45 : 0.7);
    // Bumbo em todos os tempos, palmas e caixa no 2 e no 4, chimbal no contratempo.
    for (let k = 0; k < 4; k++) add('bumbo', base + k, 0.5, 0, k === 0 ? 1 : 0.85);
    add('caixa', base + 1, 0.25, 0, 0.5);
    add('caixa', base + 3, 0.25, 0, 0.55);
    add('palma', base + 1, 0.25, 0, 0.6);
    add('palma', base + 3, 0.25, 0, 0.65);
    for (let k = 0; k < 4; k++) add('chimbal', base + k + 0.5, 0.15, 0, 0.5);
    if (intensidade > 0.35) for (let k = 0; k < 8; k++) if (r() < intensidade) add('chimbal', base + k * 0.5 + 0.25, 0.06, 0, 0.18);
    // Arpejo em semicolcheias: quanto mais commits no mês, mais denso.
    const arp = [acorde[0], acorde[1], acorde[2], acorde[1] + 12, acorde[2] + 12, acorde[1] + 12, acorde[2], acorde[1]];
    const passo = intensidade > 0.5 ? 0.25 : 0.5;
    for (let k = 0; k * passo < 4; k++) add('arpejo', base + k * passo, passo * 0.9, trilha.raiz + arp[k % arp.length], 0.3 + intensidade * 0.25);

    // Melodia: 1 a 8 notas, proporcional aos commits do mês.
    const quantas = Math.max(1, Math.round(intensidade * 8));
    const posicoes: number[] = [];
    const livres = [0, 1, 2, 3, 4, 5, 6, 7];
    for (let i = 0; i < quantas && livres.length; i++) posicoes.push(livres.splice(Math.floor(r() * livres.length), 1)[0]);
    posicoes.sort((a, b) => a - b);
    posicoes.forEach((p, i) => {
      const hora = sortearHora(horas, r);
      const grau = trilha.escala[hora % trilha.escala.length];
      const oitava = hora >= 18 || hora < 6 ? 12 : 0; // noite canta mais alto
      const proxima = posicoes[i + 1] ?? 8;
      add('melodia', base + p * 0.5, Math.min(1.5, (proxima - p) * 0.5), trilha.raiz + grau + oitava, 0.45 + intensidade * 0.3);
    });
  }

  return {
    perfil, nome: trilha.nome, tom: trilha.tom, bpm, timbre: trilha.timbre,
    batidas: 48, segundos: (48 * 60) / bpm, eventos,
  };
}
