import { conquistas, TOTAL_CONQUISTAS } from './conquistas';
import { nivel } from './nivel';
import type { Cartao, Stats } from './tipos';

// A estrela do commitei reage a cada cartão: chorando, triste, com raiva, feliz, muito feliz
// ou, na expressão máxima, de óculos escuros dirigindo um conversível.

export type Humor = 'chorando' | 'triste' | 'raiva' | 'feliz' | 'muito-feliz' | 'lendario';
export interface Reacao { humor: Humor; fala: string }

const r = (humor: Humor, fala: string): Reacao => ({ humor, fala });

function escada(v: number, degraus: [number, Reacao][], piso: Reacao): Reacao {
  for (const [min, reacao] of degraus) if (v >= min) return reacao;
  return piso;
}

function doPerfil(id: string, s: Stats): Reacao {
  switch (id) {
    case 'capa': return r('feliz', 'Bora ver o seu ano!');
    case 'total': return escada(s.total, [[1500, r('lendario', 'Ano lendário. Respeito.')], [600, r('muito-feliz', 'Que ano produtivo!')], [150, r('feliz', 'Bom ritmo!')], [30, r('triste', 'Dava para ter mais...')]], r('chorando', 'Quase nada... tudo bem?'));
    case 'horario': return s.madrugadaPct >= 0.25 ? r('raiva', 'Vai dormir, criatura!') : s.horaCampea >= 9 && s.horaCampea <= 18 ? r('feliz', 'Horário de gente sã.') : r('feliz', 'Cada um no seu horário.');
    case 'calendario': return escada(s.dias, [[200, r('lendario', 'Presente o ano inteiro!')], [100, r('muito-feliz', 'Quase todo dia aqui!')], [40, r('feliz', 'Apareceu bastante.')]], r('triste', 'Sumiu um bocado...'));
    case 'sequencia': return escada(s.sequencia.dias, [[60, r('lendario', 'Sequência absurda!')], [21, r('muito-feliz', 'Não larga o teclado!')], [7, r('feliz', 'Uma semana firme.')]], r('triste', 'Faltou constância...'));
    case 'dia-insano': return (s.diaInsano?.commits || 0) >= 40 ? r('muito-feliz', 'Que dia foi esse?!') : r('feliz', 'Dia de foco.');
    case 'mensagem': return r('chorando', 'Eu sinto a sua dor.');
    case 'persona': return r('muito-feliz', 'Esse é o seu estilo!');
    case 'sextou': return s.sextou >= 20 ? r('raiva', 'Deploy na sexta?!') : s.sextou > 0 ? r('triste', 'Coragem, hein...') : r('feliz', 'Sexta é sagrada.');
    case 'feriado': return s.feriadoTotal > 0 ? r('chorando', 'Nem no feriado?') : r('feliz', 'Feriado respeitado.');
    case 'tipos': return s.total && s.tipos.corrigiu / s.total >= 0.4 ? r('raiva', 'Quanto bug, meu Deus!') : r('feliz', 'Construiu bastante.');
    case 'conquistas': {
      const ganhas = conquistas(s).filter((c) => c.ganhou).length / TOTAL_CONQUISTAS;
      return escada(ganhas, [[0.6, r('lendario', 'Colecionador de troféu!')], [0.3, r('muito-feliz', 'Bela coleção!')]], r('feliz', 'Tem muito por vir.'));
    }
    case 'nivel': {
      const n = nivel(s).nivel;
      return escada(n, [[6, r('lendario', 'Nível de lenda!')], [4, r('muito-feliz', 'Subiu bonito!')], [2, r('feliz', 'Evoluindo!')]], r('triste', 'Todo mito começou assim.'));
    }
    case 'obra-prima': return (s.projetos?.obraPrima?.estrelas || 0) >= 50 ? r('lendario', 'Isso é obra de arte!') : r('muito-feliz', 'Que projeto!');
    case 'canteiro': {
      const p = s.projetos;
      return p?.abandonado || p?.obraParada || p?.cemiterio ? r('chorando', 'Tanta obra parada...') : r('feliz', 'Canteiro em dia.');
    }
    case 'stack': return s.projetos?.stackDor ? r('raiva', `${s.projetos.stackDor.nome} de novo?!`) : r('feliz', 'Relação saudável.');
    default: return r('feliz', 'Olha só!');
  }
}

function doVersus(id: string, a: Stats, b: Stats): Reacao {
  const duelo = (va: number, vb: number): Reacao => {
    if (va === vb) return r('feliz', 'Empate! Que tensão.');
    const razao = Math.max(va, vb) / Math.max(1, Math.min(va, vb));
    return razao >= 3 ? r('lendario', 'Atropelou!') : razao >= 1.5 ? r('muito-feliz', 'Vitória clara!') : r('feliz', 'Foi por pouco!');
  };
  switch (id) {
    case 'vs-capa': return r('feliz', 'Que comece o duelo!');
    case 'vs-commits': return duelo(a.total, b.total);
    case 'vs-dias': return duelo(a.dias, b.dias);
    case 'vs-sequencia': return duelo(a.sequencia.dias, b.sequencia.dias);
    case 'vs-estrelas': return duelo(a.estrelas || 0, b.estrelas || 0);
    case 'vs-sextou': return a.sextou + b.sextou >= 20 ? r('raiva', 'Vocês dois, na sexta?!') : r('feliz', 'Sexta com juízo.');
    case 'vs-horario': return Math.max(a.madrugadaPct, b.madrugadaPct) >= 0.25 ? r('raiva', 'Alguém aqui não dorme!') : r('feliz', 'Os dois dormem bem.');
    case 'vs-canteiro': return r('chorando', 'Quanta obra parada...');
    case 'vs-stack': return r('raiva', 'Briga de stack!');
    case 'vs-obra-prima': return r('muito-feliz', 'Duas obras de respeito!');
    case 'vs-estilo': return a.persona.id === b.persona.id ? r('muito-feliz', 'Parecem gêmeos!') : r('feliz', 'Estilos opostos!');
    case 'vs-resultado': return r('lendario', 'Temos um vencedor!');
    default: return r('feliz', 'Que duelo!');
  }
}

function doTime(id: string, membros: Stats[]): Reacao {
  const total = membros.reduce((x, s) => x + s.total, 0);
  switch (id) {
    case 'time-capa': return r('feliz', 'O squad chegou!');
    case 'time-numeros': return total >= 3000 ? r('lendario', 'Squad lendário!') : r('muito-feliz', 'Que time!');
    case 'time-fatias': {
      const maior = Math.max(...membros.map((s) => s.total)) / Math.max(1, total);
      return maior >= 0.5 ? r('triste', 'Um carregando o resto...') : r('feliz', 'Time unido!');
    }
    case 'time-relogio': return membros.some((s) => s.horaCampea < 6) ? r('raiva', 'Tem gente sem dormir!') : r('feliz', 'Todo mundo descansado.');
    case 'time-papeis': return r('muito-feliz', 'Cada um com seu dom!');
    case 'time-meses': return r('feliz', 'Que mês quente!');
    case 'time-linguagens': return membros.some((s) => s.idiomas.length > 3) ? r('muito-feliz', 'Time poliglota!') : r('feliz', 'Stack afinada!');
    case 'time-categorias': return r('muito-feliz', 'Todo mundo brilhou!');
    case 'time-podio': return r('lendario', 'Que pódio!');
    case 'time-tabela': return r('muito-feliz', 'Parabéns, MVP!');
    default: return r('feliz', 'Bora, time!');
  }
}

export type Contexto = { tipo: 'perfil'; stats: Stats } | { tipo: 'versus'; a: Stats; b: Stats } | { tipo: 'time'; membros: Stats[] };

export function reacoes(cartoes: Cartao[], ctx: Contexto): Reacao[] {
  return cartoes.map((c) => (ctx.tipo === 'perfil' ? doPerfil(c.id, ctx.stats) : ctx.tipo === 'versus' ? doVersus(c.id, ctx.a, ctx.b) : doTime(c.id, ctx.membros)));
}

export function reacaoDoFinal(ctx: Contexto): Reacao {
  if (ctx.tipo === 'perfil') return ctx.stats.total >= 600 ? r('lendario', 'Que ano, hein!') : r('muito-feliz', 'Seu ano em uma cena!');
  return r('lendario', ctx.tipo === 'versus' ? 'Corrida espacial!' : 'Rumo à galáxia!');
}
