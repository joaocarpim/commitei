import type { Stats } from './tipos';

// Conquistas: selos com regras simples, calculados só a partir das estatísticas.

export interface Conquista {
  id: string;
  nome: string;
  descricao: string;
  /** Como destravar, mostrado quando ainda está bloqueada. */
  dica: string;
  cor: string;
  ganhou: boolean;
}

interface Regra {
  id: string;
  nome: string;
  descricao: string;
  dica: string;
  cor: string;
  teste: (s: Stats) => boolean;
}

const dia = (s: Stats, mmdd: string): number => s.porDia[`${s.ano}-${mmdd}`] || 0;

const REGRAS: Regra[] = [
  { id: 'centena', nome: 'Centenário', descricao: '100 commits no ano', dica: 'Chegue a 100 commits no ano', cor: '#4F61F6', teste: (s) => s.total >= 100 },
  { id: 'milhar', nome: 'Mil e uma noites', descricao: '1.000 commits no ano', dica: 'Chegue a 1.000 commits no ano', cor: '#6D3BF2', teste: (s) => s.total >= 1000 },
  { id: 'semana', nome: 'Semana cheia', descricao: '7 dias seguidos com commit', dica: 'Commite 7 dias seguidos', cor: '#5BE49B', teste: (s) => s.sequencia.dias >= 7 },
  { id: 'mes', nome: 'Mês de ferro', descricao: '30 dias seguidos com commit', dica: 'Commite 30 dias seguidos', cor: '#0F5B46', teste: (s) => s.sequencia.dias >= 30 },
  { id: 'coruja', nome: 'Turno da noite', descricao: '50 commits depois da meia-noite', dica: 'Faça 50 commits entre 0h e 6h', cor: '#15152B', teste: (s) => s.madrugada >= 50 },
  { id: 'galo', nome: 'Primeiro a chegar', descricao: '20% dos commits antes das 8h', dica: 'Faça 20% dos commits antes das 8h', cor: '#FF6A2B', teste: (s) => s.manhaCedoPct >= 0.2 },
  { id: 'sextou', nome: 'Sem medo da sexta', descricao: '10 commits na sexta depois das 16h', dica: 'Commite 10 vezes numa sexta depois das 16h', cor: '#FFC529', teste: (s) => s.sextou >= 10 },
  { id: 'feriado', nome: 'Feriado? Que feriado?', descricao: 'Commitou em feriado nacional', dica: 'Commite num feriado nacional', cor: '#FF3E8E', teste: (s) => s.feriadoTotal > 0 },
  { id: 'natal', nome: 'Papai Noel do código', descricao: 'Commitou no Natal', dica: 'Commite no dia 25 de dezembro', cor: '#E02424', teste: (s) => dia(s, '12-25') > 0 },
  { id: 'reveillon', nome: 'Virada no terminal', descricao: 'Commitou no último dia do ano', dica: 'Commite no dia 31 de dezembro', cor: '#FFC529', teste: (s) => dia(s, '12-31') > 0 },
  { id: 'maratona', nome: 'Maratona', descricao: '10 commits ou mais num dia só', dica: 'Faça 10 commits num dia só', cor: '#6D3BF2', teste: (s) => (s.diaInsano?.commits ?? 0) >= 10 },
  { id: 'fimdesemana', nome: 'Plantão', descricao: '25% dos commits no fim de semana', dica: 'Faça 25% dos commits no sábado e no domingo', cor: '#0F5B46', teste: (s) => s.fimDeSemanaPct >= 0.25 },
  { id: 'segunda', nome: 'Segunda? Não conheço', descricao: 'Nenhum commit numa segunda-feira', dica: 'Passe o ano sem commitar numa segunda (com 50+ commits)', cor: '#4F61F6', teste: (s) => s.total >= 50 && s.semana[1] === 0 },
  { id: 'fix', nome: 'Bombeiro', descricao: '30% dos commits com "fix"', dica: 'Use "fix" em 30% das mensagens', cor: '#FF6A2B', teste: (s) => s.total >= 20 && s.contagens.fix / s.total >= 0.3 },
  { id: 'poliglota', nome: 'Poliglota', descricao: '4 linguagens ou mais', dica: 'Mexa em 4 linguagens diferentes', cor: '#5BE49B', teste: (s) => s.idiomas.length >= 4 },
  { id: 'almoco', nome: 'Marmita e merge', descricao: '15 commits na hora do almoço', dica: 'Faça 15 commits entre 12h e 13h', cor: '#FF3E8E', teste: (s) => s.almoco >= 15 },
];

export function conquistas(s: Stats): Conquista[] {
  return REGRAS.map((r) => ({ id: r.id, nome: r.nome, descricao: r.descricao, dica: r.dica, cor: r.cor, ganhou: s.total > 0 && r.teste(s) }));
}

export const TOTAL_CONQUISTAS = REGRAS.length;
