export interface Commit {
  hash: string;
  /** Data e hora no relógio de quem commitou, sem fuso: "2026-03-05T23:41:12". */
  relogio: string;
  data: string;
  hora: number;
  minuto: number;
  msg: string;
  add: number;
  del: number;
  idiomas: Record<string, number>;
  repo: string;
}

export type Fonte = 'github' | 'log' | 'demo';

export interface Persona {
  id: string;
  titulo: string;
  texto: string;
}

export interface MensagemCandidata {
  msg: string;
  data: string;
  hora: string;
  pontos: number;
}

export interface Stats {
  ano: number;
  nome: string;
  usuario: string;
  fonte: Fonte;
  linhasConhecidas: boolean;
  estrelas: number | null;
  total: number;
  dias: number;
  nRepos: number;
  repos: { nome: string; commits: number }[];
  primeiro: string | null;
  ultimo: string | null;
  horas: number[];
  semana: number[];
  meses: number[];
  porDia: Record<string, number>;
  madrugada: number;
  madrugadaPct: number;
  manhaCedoPct: number;
  fimDeSemana: number;
  fimDeSemanaPct: number;
  expedientePct: number;
  horaCampea: number;
  semanaCampea: number;
  mesCampeao: number;
  linhasAdd: number;
  linhasDel: number;
  sequencia: { dias: number; inicio: string | null; fim: string | null };
  pausa: { dias: number; de: string | null; ate: string | null };
  diaInsano: { data: string; commits: number; primeiro: string; ultimo: string; linhas: number } | null;
  idiomas: { nome: string; linhas: number; pct: number }[];
  palavras: { palavra: string; n: number }[];
  contagens: { fix: number; ajuste: number; corrige: number; wip: number; teste: number };
  semMensagemReal: number;
  desesperadas: MensagemCandidata[];
  tipoMensagem: 'desespero' | 'curta';
  mediaPorDiaAtivo: number;
  top10Pct: number;
  diasNoAno: number;
  sextou: number;
  sextaMaisTarde: { data: string; hora: string } | null;
  feriados: { nome: string; n: number }[];
  feriadoTotal: number;
  almoco: number;
  tipos: { criou: number; corrigiu: number; ajustou: number; outros: number };
  maiorCommit: { linhas: number; data: string } | null;
  persona: Persona;
  /** Leitura dos projetos públicos do ano (precisa da lista de repositórios). */
  projetos?: Projetos;
}

export interface ProjetoDestaque {
  nome: string;
  /** Linha principal, curta. */
  fato: string;
  /** Detalhe, com o humor. */
  detalhe: string;
}

export interface Projetos {
  obraPrima: (ProjetoDestaque & { estrelas: number; commits: number; linguagem: string | null }) | null;
  obraParada: ProjetoDestaque | null;
  abandonado: ProjetoDestaque | null;
  fenix: ProjetoDestaque | null;
  bombeiro: ProjetoDestaque | null;
  coruja: ProjetoDestaque | null;
  cemiterio: { quantos: number; maisAntigo: string | null; anos: number } | null;
  stackAmor: ProjetoDestaque | null;
  stackDor: ProjetoDestaque | null;
  stackEsquecida: ProjetoDestaque | null;
}

export interface Resumo {
  nome: string;
  usuario: string;
  total: number;
  dias: number;
  sequencia: number;
  madrugadaPct: number;
  sextou: number;
  estrelas: number | null;
}

export interface Cartao {
  id: string;
  titulo: string;
  svg: string;
}

export interface OpcoesCartao {
  nome: string;
  mostrarRepos: boolean;
  mensagem: number;
  rival: Resumo | null;
}

/** Posição em relação a quem já usou o commitei: percentual de perfis abaixo, de 0 a 100. */
export interface Comunidade {
  amostra: number;
  total: number;
  dias: number;
  sequencia: number;
  madrugada: number;
}
