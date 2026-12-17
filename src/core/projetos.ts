import type { Commit, ProjetoDestaque, Projetos } from './tipos';

// Leitura dos projetos públicos do ano, com nomes bem-humorados: a obra-prima, a obra parada,
// o projeto que alguém começou e abandonou, a fênix, o bombeiro, a coruja, o cemitério e a stack
// de amor e ódio. Tudo sai dos commits públicos e da lista pública de repositórios.

export interface RepoInfo {
  nome: string;
  linguagem: string | null;
  estrelas: number;
  fork: boolean;
  criado: string | null;
  ultimoPush: string | null;
  arquivado: boolean;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const curto = (nome: string): string => nome.split('/').pop() || nome;
const dataBR = (iso: string): string => `${Number(iso.slice(8, 10))} de ${MESES[Number(iso.slice(5, 7)) - 1]}`;
const dia = (iso: string): number => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 86_400_000;
const pct = (v: number): string => `${Math.round(v * 100)}%`;
const CORRECAO = /\b(fix|fixes|fixed|hotfix|bug|bugfix|corrig|correç|conserta|arrum|ajuste urgente|revert)/i;
const plural = (n: number, um: string, varios: string): string => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : varios}`;

interface PorRepo { nome: string; commits: Commit[]; dias: string[]; primeiro: string; ultimo: string; fix: number; noite: number; linguagem: string | null }

function agrupar(commits: Commit[], repos: Map<string, RepoInfo>): PorRepo[] {
  const mapa = new Map<string, Commit[]>();
  for (const c of commits) {
    const l = mapa.get(c.repo) ?? [];
    l.push(c);
    mapa.set(c.repo, l);
  }
  return [...mapa.entries()].map(([nome, lista]) => {
    const ordem = [...lista].sort((a, b) => (a.relogio < b.relogio ? -1 : 1));
    const dias = [...new Set(ordem.map((c) => c.data))];
    const idiomas = new Map<string, number>();
    ordem.forEach((c) => Object.entries(c.idiomas).forEach(([k, v]) => idiomas.set(k, (idiomas.get(k) || 0) + (v || 1))));
    const principal = [...idiomas.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? repos.get(nome.toLowerCase())?.linguagem ?? null;
    return {
      nome, commits: ordem, dias, primeiro: ordem[0].data, ultimo: ordem[ordem.length - 1].data,
      fix: ordem.filter((c) => CORRECAO.test(c.msg)).length, noite: ordem.filter((c) => c.hora < 6).length, linguagem: principal,
    };
  });
}

/**
 * @param hoje dia de referência (AAAA-MM-DD) para contar "faz X dias"; no ano atual é hoje, num ano passado é 31/12.
 */
export function analisarProjetos(commits: Commit[], lista: RepoInfo[], ano: number, hoje: string): Projetos {
  const repos = new Map(lista.map((r) => [r.nome.toLowerCase(), r]));
  const ref = hoje.slice(0, 4) === String(ano) ? hoje : `${ano}-12-31`;
  const grupos = agrupar(commits, repos).filter((g) => !repos.get(g.nome.toLowerCase())?.fork);
  const info = (g: PorRepo) => repos.get(g.nome.toLowerCase());
  const usados = new Set<string>();
  const escolher = <T>(candidatos: PorRepo[], nota: (g: PorRepo) => number, montar: (g: PorRepo) => T): T | null => {
    const g = candidatos.filter((x) => !usados.has(x.nome)).sort((a, b) => nota(b) - nota(a))[0];
    if (!g) return null;
    usados.add(g.nome);
    return montar(g);
  };

  // A obra-prima: onde você mais trabalhou, com peso para as estrelas.
  const obraPrima = escolher(grupos, (g) => g.commits.length + g.dias.length * 2 + (info(g)?.estrelas || 0) * 3, (g) => {
    const estrelas = info(g)?.estrelas || 0;
    const meses = `${MESES[Number(g.primeiro.slice(5, 7)) - 1]} a ${MESES[Number(g.ultimo.slice(5, 7)) - 1]}`;
    return {
      nome: curto(g.nome),
      fato: `${plural(g.commits.length, 'commit', 'commits')} em ${plural(g.dias.length, 'dia', 'dias')}`,
      detalhe: g.primeiro.slice(5, 7) === g.ultimo.slice(5, 7) ? `Tudo em ${MESES[Number(g.primeiro.slice(5, 7)) - 1]}. Intensidade de quem tinha prazo.` : `De ${meses}. ${estrelas >= 10 ? `E ainda levou ${plural(estrelas, 'estrela', 'estrelas')}.` : 'O projeto que não te deixou em paz.'}`,
      estrelas, commits: g.commits.length, linguagem: g.linguagem,
    };
  });

  // Começou e abandonou: criado no ano, poucos commits todos na primeira semana, e nada depois.
  const abandonado = escolher(
    grupos.filter((g) => {
      const criado = info(g)?.criado;
      return Boolean(criado && criado.startsWith(String(ano))) && g.commits.length <= 6 && dia(g.ultimo) - dia(g.primeiro) <= 7 && dia(ref) - dia(g.ultimo) >= 30;
    }),
    (g) => dia(ref) - dia(g.ultimo),
    (g) => ({
      nome: curto(g.nome),
      fato: `Criado em ${dataBR(info(g)!.criado!)}`,
      detalhe: `${plural(g.commits.length, 'commit', 'commits')} em ${plural(dia(g.ultimo) - dia(g.primeiro) + 1, 'dia', 'dias')} e depois silêncio total. Alguém começou e abandonou.`,
    }),
  );

  // Obra parada: teve trabalho de verdade e ninguém aparece lá faz tempo.
  const obraParada = escolher(
    grupos.filter((g) => g.commits.length >= 5 && dia(ref) - dia(g.ultimo) >= 75),
    (g) => (dia(ref) - dia(g.ultimo)) * Math.log2(g.commits.length + 1),
    (g) => ({
      nome: curto(g.nome),
      fato: `Último commit em ${dataBR(g.ultimo)}`,
      detalhe: `${plural(g.commits.length, 'commit', 'commits')} e depois ${plural(dia(ref) - dia(g.ultimo), 'dia', 'dias')} sem ninguém passar lá. Placa na porta: obra embargada.`,
    }),
  );

  // Fênix: ficou parado muito tempo (45 dias ou mais) e voltou.
  const pausa = (g: PorRepo): { dias: number; volta: string } => {
    let maior = 0;
    let volta = g.dias[0];
    g.dias.slice(1).forEach((d, i) => { const p = dia(d) - dia(g.dias[i]); if (p > maior) { maior = p; volta = d; } });
    return { dias: maior, volta };
  };
  const fenix = escolher(
    grupos.filter((g) => g.dias.length >= 4 && pausa(g).dias >= 45),
    (g) => pausa(g).dias,
    (g) => ({ nome: curto(g.nome), fato: `${pausa(g).dias} dias parado`, detalhe: `Voltou das cinzas em ${dataBR(pausa(g).volta)}. Ninguém esperava, nem o próprio repositório.` }),
  );

  // O bombeiro: o repositório onde quase tudo é correção.
  const bombeiro = escolher(
    grupos.filter((g) => g.commits.length >= 5 && g.fix / g.commits.length >= 0.3),
    (g) => g.fix / g.commits.length,
    (g) => ({ nome: curto(g.nome), fato: `${pct(g.fix / g.commits.length)} dos commits são correção`, detalhe: 'Ali não se desenvolve, se apaga incêndio. Traga o extintor.' }),
  );

  // A coruja: o projeto que só anda de madrugada.
  const coruja = escolher(
    grupos.filter((g) => g.commits.length >= 5 && g.noite / g.commits.length >= 0.25),
    (g) => g.noite / g.commits.length,
    (g) => ({ nome: curto(g.nome), fato: `${pct(g.noite / g.commits.length)} dos commits antes das 6h`, detalhe: 'Esse projeto só anda quando a casa dorme.' }),
  );

  // O cemitério: repositórios seus, sem fork, sem push há mais de um ano.
  const mortos = lista.filter((r) => !r.fork && r.ultimoPush && dia(ref) - dia(r.ultimoPush) > 365);
  const maisAntigo = mortos.sort((a, b) => (a.ultimoPush! < b.ultimoPush! ? -1 : 1))[0];
  const cemiterio = mortos.length >= 2
    ? { quantos: mortos.length, maisAntigo: maisAntigo ? curto(maisAntigo.nome) : null, anos: maisAntigo ? Math.floor((dia(ref) - dia(maisAntigo.ultimoPush!)) / 365) : 0 }
    : null;

  // Stack: amor (onde mais commitou), dor de cabeça (mais correção) e a esquecida (só no começo do ano).
  const porLingua = new Map<string, { n: number; fix: number; ultimo: string; primeiro: string }>();
  for (const g of grupos) {
    if (!g.linguagem) continue;
    const l = porLingua.get(g.linguagem) ?? { n: 0, fix: 0, ultimo: g.ultimo, primeiro: g.primeiro };
    l.n += g.commits.length;
    l.fix += g.fix;
    if (g.ultimo > l.ultimo) l.ultimo = g.ultimo;
    if (g.primeiro < l.primeiro) l.primeiro = g.primeiro;
    porLingua.set(g.linguagem, l);
  }
  const linguas = [...porLingua.entries()];
  const totalCommits = Math.max(1, linguas.reduce((a, [, l]) => a + l.n, 0));
  const amor = linguas.sort((a, b) => b[1].n - a[1].n)[0];
  const stackAmor: ProjetoDestaque | null = amor
    ? { nome: amor[0], fato: `${pct(amor[1].n / totalCommits)} dos commits`, detalhe: amor[1].n / totalCommits >= 0.7 ? 'Monogamia de stack. Nem olha para os lados.' : 'O porto seguro de todo dia.' }
    : null;
  const dor = linguas.filter(([nome, l]) => nome !== amor?.[0] && l.n >= 5).sort((a, b) => b[1].fix / b[1].n - a[1].fix / a[1].n)[0];
  const stackDor: ProjetoDestaque | null = dor && dor[1].fix / dor[1].n >= 0.2
    ? { nome: dor[0], fato: `${pct(dor[1].fix / dor[1].n)} dos commits consertando algo`, detalhe: 'Relação complicada. Toda vez que mexe, quebra alguma coisa.' }
    : null;
  const esquecida = linguas.filter(([nome, l]) => nome !== amor?.[0] && nome !== dor?.[0] && l.n >= 3 && dia(ref) - dia(l.ultimo) >= 120).sort((a, b) => b[1].n - a[1].n)[0];
  const stackEsquecida: ProjetoDestaque | null = esquecida
    ? { nome: esquecida[0], fato: `Último commit em ${dataBR(esquecida[1].ultimo)}`, detalhe: 'Foi bom enquanto durou. Ela ainda manda lembranças.' }
    : null;

  return { obraPrima, obraParada, abandonado, fenix, bombeiro, coruja, cemiterio, stackAmor, stackDor, stackEsquecida };
}

// Converte a lista crua da API do GitHub.
export function reposDaApi(lista: { full_name: string; language: string | null; stargazers_count: number; fork: boolean; created_at?: string; pushed_at?: string; archived?: boolean }[]): RepoInfo[] {
  return lista.map((r) => ({
    nome: r.full_name, linguagem: r.language, estrelas: r.stargazers_count || 0, fork: Boolean(r.fork),
    criado: r.created_at?.slice(0, 10) ?? null, ultimoPush: r.pushed_at?.slice(0, 10) ?? null, arquivado: Boolean(r.archived),
  }));
}
