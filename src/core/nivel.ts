import { conquistas } from './conquistas';
import type { Stats } from './tipos';

// Classificação do dev: pontos de experiência, nível e missões para subir de nível.

export interface Nivel {
  xp: number;
  nivel: number;
  titulo: string;
  frase: string;
  piso: number;
  teto: number | null;
  proximo: string | null;
  /** De 0 a 1, quanto falta para o próximo nível. */
  progresso: number;
  missoes: Missao[];
}

export interface Missao {
  id: string;
  texto: string;
  xp: number;
}

const NIVEIS: [number, string, string][] = [
  [0, 'Estagiário do Commit', 'Todo sênior já foi estagiário. O primeiro push é o mais difícil.'],
  [400, 'Júnior Destemido', 'Já quebrou a produção uma vez e aprendeu. Isso é crescer.'],
  [1200, 'Pleno Confiante', 'Entrega com constância. O time já confia no seu merge.'],
  [2800, 'Sênior Sábio', 'Resolve antes de alguém perceber que estava quebrado.'],
  [5500, 'Tech Lead Lendário', 'Os commits contam a história do projeto, e muitos são seus.'],
  [9000, 'Lenda do Git', 'Quando você commita, o GitHub sente.'],
  [15000, 'Mito do Merge', 'Existe uma pasta só com as suas histórias de guerra.'],
];

export function xpDe(s: Stats): number {
  const selos = conquistas(s).filter((c) => c.ganhou).length;
  return Math.round(s.total * 2 + s.dias * 8 + s.sequencia.dias * 15 + selos * 60 + Math.min(s.nRepos, 30) * 10);
}

export function nivel(s: Stats): Nivel {
  const xp = xpDe(s);
  let i = 0;
  while (i + 1 < NIVEIS.length && xp >= NIVEIS[i + 1][0]) i++;
  const [piso, titulo, frase] = NIVEIS[i];
  const prox = NIVEIS[i + 1] ?? null;
  const teto = prox ? prox[0] : null;
  const falta = teto ? teto - xp : 0;
  const missoes: Missao[] = [];
  if (teto) {
    // Missões concretas para fechar a diferença, cada uma com o XP que rende.
    const diasFaltando = Math.ceil(falta / 8 / 2);
    missoes.push({ id: 'dias', texto: `Commitar em mais ${diasFaltando} dias diferentes`, xp: diasFaltando * 8 });
    if (s.sequencia.dias < 30) {
      const meta = s.sequencia.dias < 7 ? 7 : 30;
      missoes.push({ id: 'sequencia', texto: `Fazer uma sequência de ${meta} dias seguidos`, xp: (meta - s.sequencia.dias) * 15 });
    }
    const bloqueada = conquistas(s).find((c) => !c.ganhou);
    if (bloqueada) missoes.push({ id: `selo-${bloqueada.id}`, texto: `Destravar "${bloqueada.nome}": ${bloqueada.dica.toLowerCase()}`, xp: 60 });
    missoes.push({ id: 'commits', texto: `Fazer mais ${Math.ceil(falta / 2 / 2)} commits`, xp: Math.ceil(falta / 2 / 2) * 2 });
  }
  return {
    xp, nivel: i + 1, titulo, frase, piso, teto,
    proximo: prox ? prox[1] : null,
    progresso: teto ? Math.min(1, (xp - piso) / (teto - piso)) : 1,
    missoes,
  };
}

export const TOTAL_NIVEIS = NIVEIS.length;
