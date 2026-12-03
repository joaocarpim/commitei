import type { Stats } from './tipos';

// Horóscopo de brincadeira: o signo vem do horário favorito, o ascendente do dia da semana
// e a lua da linguagem do ano. Mesmos dados, mesmo signo.

export interface Signo {
  signo: string;
  ascendente: string;
  lua: string;
  previsao: string;
}

const SIGNOS: [number, string][] = [
  [6, 'Corujário'], [9, 'Galo de Commit'], [12, 'Cafeinado'], [14, 'Marmiteiro'], [18, 'Pós-almoço Produtivo'], [22, 'Happy Hour'], [24, 'Notívago'],
];

const ASCENDENTES = ['Domingo de Plantão', 'Segunda de Café Forte', 'Terça de Reunião', 'Quarta de Foco', 'Quinta de Deploy', 'Sextou com Push', 'Sábado de Projeto Pessoal'];

const PREVISOES = [
  'Em {prox}, um bug antigo vai finalmente se revelar. Leve café.',
  'Mercúrio retrógrado no seu pipeline: revise antes do merge em {prox}.',
  'Os astros indicam um refactor que você vai adiar. De novo.',
  'Em {prox}, um "funciona na minha máquina" vai mudar a sua vida.',
  'Júpiter em casa 3 favorece testes automatizados. Os astros insistem.',
  'Cuidado com sextas-feiras em {prox}: o universo está de olho.',
  'Um code review generoso está a caminho. Retribua.',
  'Sua sequência de commits vai inspirar alguém em {prox}.',
];

export function signo(s: Stats): Signo {
  const h = s.horaCampea;
  const nome = SIGNOS.find(([limite]) => h < limite)?.[1] ?? 'Notívago';
  const lua = s.idiomas[0]?.nome ?? 'Markdown';
  const semente = (s.total * 31 + s.dias * 7 + h) % PREVISOES.length;
  return {
    signo: nome,
    ascendente: ASCENDENTES[s.semanaCampea] ?? ASCENDENTES[0],
    lua: `Lua em ${lua}`,
    previsao: PREVISOES[semente].replace('{prox}', String(s.ano + 1)),
  };
}
