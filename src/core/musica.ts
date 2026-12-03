// Compõe a trilha do seu ano a partir das estatísticas. Função pura: mesmos dados, mesma música.
// Cada compasso é um mês. As notas da melodia são os commits daquele mês, e a altura de
// cada nota vem do horário em que você costuma commitar. Mês sem commit fica só com o acorde.

import type { Stats } from './tipos';

interface Trilha { nome: string; tom: string; raiz: number; escala: number[]; acordes: number[][]; bpm: [number, number]; timbre: OscillatorType }

export interface EventoMusical { tipo: 'acorde' | 'baixo' | 'bumbo' | 'caixa' | 'chimbal' | 'melodia'; t: number; dur: number; nota: number; vel: number }

export interface Composicao { perfil: string; nome: string; tom: string; bpm: number; timbre: OscillatorType; batidas: number; segundos: number; eventos: EventoMusical[] }

const TRILHAS: Record<string, Trilha> = {
  coruja: { nome: 'lo-fi de madrugada', tom: 'lá menor', raiz: 57, escala: [0, 3, 5, 7, 10], acordes: [[0, 3, 7], [-4, 0, 3], [-9, -5, 0], [-2, 2, 5]], bpm: [78, 92], timbre: 'triangle' },
  madrugador: { nome: 'manhã de café passado', tom: 'dó maior', raiz: 60, escala: [0, 2, 4, 7, 9], acordes: [[0, 4, 7], [-3, 0, 4], [-7, -3, 0], [-5, -1, 2]], bpm: [100, 112], timbre: 'square' },
  plantonista: { nome: 'plantão de domingo', tom: 'ré dórico', raiz: 62, escala: [0, 2, 3, 7, 9], acordes: [[0, 3, 7], [-2, 2, 5], [-7, -3, 0], [-5, -2, 2]], bpm: [88, 98], timbre: 'triangle' },
  maratonista: { nome: 'sprint sem fim', tom: 'mi mixolídio', raiz: 64, escala: [0, 2, 4, 7, 10], acordes: [[0, 4, 7], [-2, 2, 5], [-7, -3, 0], [-5, -1, 2]], bpm: [108, 122], timbre: 'square' },
  faxineiro: { nome: 'refatoração tranquila', tom: 'sol menor', raiz: 55, escala: [0, 3, 5, 7, 10], acordes: [[0, 3, 7], [-4, 0, 3], [-2, 2, 5], [-5, -2, 2]], bpm: [84, 94], timbre: 'sine' },
  rajada: { nome: 'deploy em rajada', tom: 'si menor', raiz: 59, escala: [0, 3, 5, 7, 10], acordes: [[0, 3, 7], [-4, 0, 3], [-9, -5, 0], [-2, 2, 5]], bpm: [116, 128], timbre: 'sawtooth' },
  expediente: { nome: 'das nove às seis', tom: 'fá maior', raiz: 65, escala: [0, 2, 4, 7, 9], acordes: [[0, 4, 7], [-7, -3, 0], [-3, 0, 4], [-5, -1, 2]], bpm: [92, 102], timbre: 'triangle' },
  constante: { nome: 'ritmo de cruzeiro', tom: 'sol maior', raiz: 55, escala: [0, 2, 4, 7, 9], acordes: [[0, 4, 7], [-5, -1, 2], [-3, 0, 4], [-7, -3, 0]], bpm: [90, 100], timbre: 'triangle' },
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

    add('baixo', base, 1.5, trilha.raiz + acorde[0] - 24, 0.7);
    add('baixo', base + 2, 1.5, trilha.raiz + acorde[0] - 24 + (r() < 0.5 ? 7 : 0), 0.6);
    add('bumbo', base, 0.5, 0, 0.9);
    add('bumbo', base + 2, 0.5, 0, 0.8);
    if (intensidade > 0.6) add('bumbo', base + 2.5, 0.5, 0, 0.55);
    add('caixa', base + 1, 0.25, 0, 0.55);
    add('caixa', base + 3, 0.25, 0, 0.6);
    for (let i = 0; i < 8; i++) {
      if (r() < 0.35 + intensidade * 0.6) add('chimbal', base + i * 0.5, 0.1, 0, i % 2 ? 0.25 : 0.4);
    }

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
