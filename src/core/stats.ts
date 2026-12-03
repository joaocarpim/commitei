import { diaDaSemana, diasNoAno, numeroDoDia, dataDoNumero } from './datas';
import { feriados } from './feriados';
import type { Commit, Fonte, MensagemCandidata, Persona, Stats } from './tipos';

const NAO_E_LINGUAGEM = new Set(['Markdown', 'JSON', 'YAML', 'XML']);

const PREFIXO_CONVENCIONAL = /^\s*(feat|fix|chore|docs|refactor|test|tests|style|perf|build|ci|revert|hotfix)(\([^)]*\))?!?:\s*/i;

const IGNORADAS = new Set((
  'the and for with from into this that merge branch pull request para com uma uns umas nos nas das dos que não por mais sem como seu sua ser foi são tem mas ' +
  'também isso esse essa este esta aqui ainda quando onde pra pro num numa ele ela eles elas você nosso nossa está estão'
).split(' '));

// Frases de quem já passou do ponto.
const FRASES_DE_DESESPERO = [
  /agora vai/i, /de novo/i, /pelo amor/i, /socorro/i, /por favor/i, /\bpls\b|\bplease\b/i,
  /[uú]ltima vez/i, /finalmente/i, /\bwtf\b|\baff+\b/i, /desisto/i, /n[aã]o funciona/i,
  /quebrou|quebrei/i, /tentando|trying/i, /mais uma/i, /misericórdia|misericordia/i, /meu deus|ai meu/i,
  /try again|one more|once more/i, /deveria funcionar|should work/i,
];

// Classifica pelo que a mensagem diz, em português ou no padrão feat/fix.
export function tipoDoCommit(msg: string): keyof Stats['tipos'] {
  const m = msg.toLowerCase();
  if (/^\s*(fix|hotfix|revert)\b|\b(fix|fixes|fixed|bug|bugfix|corrig\w*|corre[cç][aã]o|conserta\w*|erro)\b/.test(m)) return 'corrigiu';
  if (/^\s*feat\b|\b(add|adiciona\w*|cria\w*|nov[oa]s?|implementa\w*|feature|inicial|initial)\b/.test(m)) return 'criou';
  if (/^\s*(refactor|style|perf|chore)\b|\b(ajust\w*|refator\w*|melhor\w*|limp\w*|remove\w*|atualiza\w*|update\w*|renome\w*|organiza\w*)\b/.test(m)) return 'ajustou';
  return 'outros';
}

function normalizarMensagem(msg: string): string {
  return msg.toLowerCase().replace(/\d+/g, '#').replace(/\s+/g, ' ').trim();
}

export function pontuarDesespero(msg: string, hora: number, repeticoes: number): number {
  let pontos = 0;
  for (const re of FRASES_DE_DESESPERO) if (re.test(msg)) pontos += 4;
  if (/!{2,}/.test(msg)) pontos += 3;
  if (/\?{2,}/.test(msg)) pontos += 2;
  const letras = msg.replace(/[^A-Za-zÀ-ÿ]/g, '');
  if (letras.length >= 6 && letras.replace(/[^A-ZÀ-Ý]/g, '').length / letras.length > 0.7) pontos += 3;
  if (/(\b[\wÀ-ÿ]+\b)(\s+\1\b)+/i.test(msg)) pontos += 3;
  if (msg.trim().length <= 2) pontos += 2;
  pontos += Math.min(repeticoes, 3) * 2;
  if (hora < 5) pontos += 1;
  return pontos;
}

function topN<K extends string>(mapa: Map<K, number>, n: number): [K, number][] {
  return [...mapa.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n);
}

function maiorIndice(lista: number[]): number {
  let melhor = 0;
  lista.forEach((v, i) => { if (v > lista[melhor]) melhor = i; });
  return melhor;
}

type Base = Omit<Stats, 'persona'>;

function arquetipo(s: Base): Persona {
  const candidatos = [
    { id: 'coruja', ok: s.madrugadaPct >= 0.18, peso: s.madrugadaPct, titulo: 'A Coruja',
      texto: `${Math.round(s.madrugadaPct * 100)}% dos seus commits saíram depois da meia-noite. O bug sabe, o travesseiro também.` },
    { id: 'madrugador', ok: s.manhaCedoPct >= 0.2, peso: s.manhaCedoPct, titulo: 'O Madrugador',
      texto: `${Math.round(s.manhaCedoPct * 100)}% dos commits antes das 8h. O café ainda estava quente.` },
    { id: 'plantonista', ok: s.fimDeSemanaPct >= 0.22, peso: s.fimDeSemanaPct, titulo: 'O Plantonista',
      texto: `${Math.round(s.fimDeSemanaPct * 100)}% dos commits no fim de semana. A produção agradece, o descanso nem tanto.` },
    { id: 'maratonista', ok: s.sequencia.dias >= 30, peso: s.sequencia.dias / 60, titulo: 'O Maratonista',
      texto: `${s.sequencia.dias} dias seguidos com commit. A constância é o seu superpoder.` },
    { id: 'faxineiro', ok: s.linhasDel > s.linhasAdd * 1.1 && s.linhasDel > 500, peso: 0.5, titulo: 'O Faxineiro',
      texto: 'Você apagou mais linhas do que escreveu. Código bom é código que deixa de existir.' },
    { id: 'rajada', ok: s.dias >= 30 && s.top10Pct >= 0.4, peso: s.top10Pct, titulo: 'O Rajada',
      texto: `Dez dias concentram ${Math.round(s.top10Pct * 100)}% do seu ano. Quando você começa, não para.` },
    { id: 'expediente', ok: s.expedientePct >= 0.6, peso: s.expedientePct, titulo: 'O Expediente',
      texto: `${Math.round(s.expedientePct * 100)}% dos commits em horário comercial. Raro, saudável e organizado.` },
  ].filter((c) => c.ok);
  candidatos.sort((a, b) => b.peso - a.peso);
  if (candidatos[0]) return { id: candidatos[0].id, titulo: candidatos[0].titulo, texto: candidatos[0].texto };
  return { id: 'constante', titulo: 'O Constante', texto: `Ritmo estável, ${s.mediaPorDiaAtivo.toFixed(1).replace('.', ',')} commits por dia ativo. Sem drama.` };
}

export interface OpcoesCalculo { ano: number; nome?: string; usuario?: string; fonte?: Fonte; estrelas?: number | null }

export function calcular(commits: Commit[], { ano, nome = '', usuario = '', fonte = 'log', estrelas = null }: OpcoesCalculo): Stats {
  const horas: number[] = Array(24).fill(0);
  const semana: number[] = Array(7).fill(0);
  const meses: number[] = Array(12).fill(0);
  const porDia: Record<string, number> = {};
  const linhasPorDia: Record<string, number> = {};
  const horariosPorDia: Record<string, string[]> = {};
  const porRepo = new Map<string, number>();
  const idiomas = new Map<string, number>();
  const palavras = new Map<string, number>();
  const contagens = { fix: 0, ajuste: 0, corrige: 0, wip: 0, teste: 0 };
  let linhasAdd = 0;
  let linhasDel = 0;
  let semMensagemReal = 0;
  const repeticoesNoDia = new Map<string, number>();
  const candidatas: (MensagemCandidata & { horaNum: number })[] = [];
  const listaFeriados = feriados(ano);
  const noFeriado = new Map<string, number>();
  let sextou = 0;
  let sextaMaisTarde: { data: string; hora: string; relogio: string } | null = null;
  let almoco = 0;
  const tipos = { criou: 0, corrigiu: 0, ajustou: 0, outros: 0 };
  let maiorCommit: { linhas: number; data: string } | null = null;

  for (const c of commits) {
    horas[c.hora]++;
    const dow = diaDaSemana(c.data);
    semana[dow]++;
    meses[Number(c.data.slice(5, 7)) - 1]++;
    porDia[c.data] = (porDia[c.data] || 0) + 1;
    linhasPorDia[c.data] = (linhasPorDia[c.data] || 0) + c.add + c.del;
    (horariosPorDia[c.data] ||= []).push(c.relogio.slice(11, 16));
    porRepo.set(c.repo, (porRepo.get(c.repo) || 0) + 1);
    linhasAdd += c.add;
    linhasDel += c.del;
    for (const [lang, n] of Object.entries(c.idiomas)) {
      if (!NAO_E_LINGUAGEM.has(lang)) idiomas.set(lang, (idiomas.get(lang) || 0) + n);
    }

    const msg = c.msg || '';
    if (dow === 5 && c.hora >= 16) {
      sextou++;
      if (!sextaMaisTarde || c.relogio.slice(11) > sextaMaisTarde.relogio.slice(11)) sextaMaisTarde = { data: c.data, hora: c.relogio.slice(11, 16), relogio: c.relogio };
    }
    if (c.hora === 12) almoco++;
    const feriado = listaFeriados.get(c.data);
    if (feriado) noFeriado.set(feriado, (noFeriado.get(feriado) || 0) + 1);
    tipos[tipoDoCommit(msg)]++;
    if (!maiorCommit || c.add + c.del > maiorCommit.linhas) maiorCommit = { linhas: c.add + c.del, data: c.data };
    if (/\b(fix|fixes|fixed|hotfix|bugfix)\b/i.test(msg)) contagens.fix++;
    if (/\bajust\w*/i.test(msg)) contagens.ajuste++;
    if (/\bcorrig\w*|\bcorre[cç][aã]o\b/i.test(msg)) contagens.corrige++;
    if (/\bwip\b/i.test(msg)) contagens.wip++;
    if (/\b(test|teste|testes|testing|testando)\b/i.test(msg)) contagens.teste++;
    if (msg.trim().length <= 3 || /^(wip|teste|test|ajuste|ajustes|fix|ok|update|atualiza[cç][aã]o)$/i.test(msg.trim())) semMensagemReal++;

    const limpa = msg.replace(PREFIXO_CONVENCIONAL, '');
    for (const p of limpa.toLowerCase().match(/[a-zà-ÿ]{3,}/g) || []) {
      if (!IGNORADAS.has(p)) palavras.set(p, (palavras.get(p) || 0) + 1);
    }

    const chave = `${c.data}|${normalizarMensagem(msg)}`;
    const rep = repeticoesNoDia.get(chave) || 0;
    repeticoesNoDia.set(chave, rep + 1);
    candidatas.push({ msg, data: c.data, hora: c.relogio.slice(11, 16), pontos: pontuarDesespero(msg, c.hora, rep), horaNum: c.hora });
  }

  const total = commits.length;
  const datas = Object.keys(porDia).sort();
  const numeros = datas.map(numeroDoDia);

  // Maior sequência e maior pausa entre dias com commit.
  let sequencia: Stats['sequencia'] = { dias: total ? 1 : 0, inicio: datas[0] || null, fim: datas[0] || null };
  let pausa: Stats['pausa'] = { dias: 0, de: null, ate: null };
  let inicioAtual = 0;
  for (let i = 1; i < numeros.length; i++) {
    const salto = numeros[i] - numeros[i - 1];
    if (salto === 1) {
      const tamanho = i - inicioAtual + 1;
      if (tamanho > sequencia.dias) sequencia = { dias: tamanho, inicio: datas[inicioAtual], fim: datas[i] };
    } else {
      inicioAtual = i;
      if (salto - 1 > pausa.dias) pausa = { dias: salto - 1, de: dataDoNumero(numeros[i - 1] + 1), ate: dataDoNumero(numeros[i] - 1) };
    }
  }

  let diaInsano: Stats['diaInsano'] = null;
  for (const d of datas) {
    if (!diaInsano || porDia[d] > diaInsano.commits || (porDia[d] === diaInsano.commits && linhasPorDia[d] > diaInsano.linhas)) {
      const h = horariosPorDia[d].slice().sort();
      diaInsano = { data: d, commits: porDia[d], primeiro: h[0], ultimo: h[h.length - 1], linhas: linhasPorDia[d] };
    }
  }

  const ordenadasPorDia = Object.values(porDia).sort((a, b) => b - a);
  const top10 = ordenadasPorDia.slice(0, 10).reduce((a, b) => a + b, 0);

  const madrugada = horas.slice(0, 6).reduce((a, b) => a + b, 0);
  const manhaCedo = horas.slice(5, 8).reduce((a, b) => a + b, 0);
  const fimDeSemana = semana[0] + semana[6];
  let expediente = 0;
  for (const c of commits) {
    const dow = diaDaSemana(c.data);
    if (dow >= 1 && dow <= 5 && c.hora >= 9 && c.hora < 18) expediente++;
  }

  const somaLang = [...idiomas.values()].reduce((a, b) => a + b, 0) || 1;
  const topLang = topN(idiomas, 6).map(([n, linhas]) => ({ nome: n, linhas, pct: linhas / somaLang }));

  let desesperadas = candidatas.filter((c) => c.pontos >= 3).sort((a, b) => b.pontos - a.pontos || (a.data < b.data ? 1 : -1)).slice(0, 5);
  let tipoMensagem: Stats['tipoMensagem'] = 'desespero';
  if (!desesperadas.length) {
    // Sem drama de verdade: a mais curta, de preferência de madrugada.
    tipoMensagem = 'curta';
    desesperadas = candidatas
      .filter((c) => c.msg.trim().length > 0)
      .sort((a, b) => a.msg.trim().length - b.msg.trim().length || b.horaNum - a.horaNum)
      .slice(0, 5);
  }

  const linhasConhecidas = linhasAdd + linhasDel > 0;
  const s: Base = {
    ano, nome, usuario, fonte, linhasConhecidas, estrelas, total, dias: datas.length,
    nRepos: porRepo.size,
    repos: topN(porRepo, 8).map(([n, c]) => ({ nome: n, commits: c })),
    primeiro: datas[0] || null, ultimo: datas[datas.length - 1] || null,
    horas, semana, meses, porDia,
    madrugada, madrugadaPct: total ? madrugada / total : 0,
    manhaCedoPct: total ? manhaCedo / total : 0,
    fimDeSemana, fimDeSemanaPct: total ? fimDeSemana / total : 0,
    expedientePct: total ? expediente / total : 0,
    horaCampea: maiorIndice(horas), semanaCampea: maiorIndice(semana), mesCampeao: maiorIndice(meses),
    linhasAdd, linhasDel,
    sequencia, pausa, diaInsano,
    idiomas: topLang,
    palavras: topN(palavras, 8).map(([palavra, n]) => ({ palavra, n })),
    contagens, semMensagemReal,
    desesperadas: desesperadas.map(({ msg, data, hora, pontos }) => ({ msg, data, hora, pontos })),
    tipoMensagem,
    sextou, sextaMaisTarde: sextaMaisTarde ? { data: sextaMaisTarde.data, hora: sextaMaisTarde.hora } : null,
    feriados: topN(noFeriado, 5).map(([nome, n]) => ({ nome, n })),
    feriadoTotal: [...noFeriado.values()].reduce((a, b) => a + b, 0),
    almoco, tipos, maiorCommit: linhasConhecidas ? maiorCommit : null,
    mediaPorDiaAtivo: datas.length ? total / datas.length : 0,
    top10Pct: total ? top10 / total : 0,
    diasNoAno: diasNoAno(ano),
  };
  return { ...s, persona: arquetipo(s) };
}
