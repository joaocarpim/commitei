import { MESES, SEMANA, formatarData } from './datas';
import type { Cartao, OpcoesCartao, Resumo, Stats } from './tipos';

// Cartões 4:5 (1080x1350). Tudo é SVG com texto escapado: cabe em página, PNG e teste.

export const L = 1080;
export const A = 1350;
export const M = 84;
export const LARG = L - M * 2;
const FONTE = "'Bricolage Grotesque','Segoe UI','Helvetica Neue',Arial,sans-serif";

export const COR = {
  cobalto: '#2336F0', ouro: '#FFC529', pinho: '#0F5B46', gelo: '#EEF1F6',
  rosa: '#FF3E8E', verdeClaro: '#7EF0B4', violeta: '#6D3BF2', tangerina: '#FF6A2B', tinta: '#15152B', branco: '#FFFFFF',
};

export function esc(s: unknown): string {
  return String(s)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u2028\u2029]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

export function fmt(n: number): string {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export interface OpcoesTexto { size?: number; peso?: number; cor?: string; anc?: 'start' | 'middle' | 'end'; ls?: number; op?: number }

export function t(x: number, y: number, s: unknown, { size = 48, peso = 500, cor = COR.branco, anc = 'start', ls = 0, op = 1 }: OpcoesTexto = {}): string {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${peso}" fill="${cor}" text-anchor="${anc}" letter-spacing="${ls}"${op < 1 ? ` opacity="${op}"` : ''}>${esc(s)}</text>`;
}

// Tamanho em que o texto cabe na largura (estimativa: a fonte é larga nos pesos altos).
export function ajustar(texto: unknown, largura: number, maximo: number, fator = 0.58): number {
  return Math.min(maximo, largura / (Math.max(1, String(texto).length) * fator));
}

export function quebrar(texto: unknown, tamanho: number, largura = LARG, fator = 0.52): string[] {
  const max = Math.max(8, Math.floor(largura / (tamanho * fator)));
  const linhas: string[] = [];
  let atual = '';
  for (let palavra of String(texto).split(/\s+/).filter(Boolean)) {
    while (palavra.length > max) {
      if (atual) { linhas.push(atual); atual = ''; }
      linhas.push(palavra.slice(0, max));
      palavra = palavra.slice(max);
    }
    if (!atual) atual = palavra;
    else if ((atual + ' ' + palavra).length <= max) atual += ' ' + palavra;
    else { linhas.push(atual); atual = palavra; }
  }
  if (atual) linhas.push(atual);
  return linhas;
}

export function bloco(linhas: string[], x: number, y: number, passo: number, opcoes: OpcoesTexto): string {
  return linhas.map((l, i) => t(x, y + i * passo, l, opcoes)).join('');
}

export function moldura(id: string, titulo: string, bg: string, fg: string, corpo: string): Cartao {
  const rodape =
    t(M, 1272, 'commitei', { size: 42, peso: 800, cor: fg }) +
    t(L - M, 1272, 'joaocarpim.github.io/commitei', { size: 30, peso: 500, cor: fg, anc: 'end', op: 0.75 });
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${A}" width="${L}" height="${A}" font-family="${FONTE}">` +
    `<defs></defs><rect width="${L}" height="${A}" fill="${bg}"/>${corpo}${rodape}</svg>`;
  return { id, titulo, svg };
}

function capa(s: Stats, o: OpcoesCartao): Cartao {
  const max = Math.max(...s.meses, 1);
  const larguraBarra = 56;
  const folga = (LARG - 12 * larguraBarra) / 11;
  const pico = s.meses.indexOf(max);
  let barras = '';
  s.meses.forEach((n, i) => {
    const h = Math.max(8, (n / max) * 230);
    barras += `<rect x="${M + i * (larguraBarra + folga)}" y="${1130 - h}" width="${larguraBarra}" height="${h}" rx="10" fill="${i === pico ? COR.ouro : COR.branco}"${i === pico ? '' : ' opacity="0.85"'}/>`;
    barras += t(M + i * (larguraBarra + folga) + larguraBarra / 2, 1182, MESES[i][0].toUpperCase(), { size: 28, anc: 'middle', op: 0.7 });
  });
  const ano = String(s.ano);
  const tamanho = ajustar(ano, LARG, 430, 0.7);
  const yAno = 190 + tamanho * 0.86;
  const corpo =
    t(M, 160, 'Seu ano em commits', { size: 56 }) +
    t(M - 10, yAno, ano, { size: tamanho, peso: 800, cor: COR.ouro, ls: -tamanho * 0.02 }) +
    (o.nome ? t(M, yAno + 100, `de ${o.nome}`, { size: 72, peso: 800 }) : '') +
    bloco(quebrar(s.fonte === 'log' ? 'Feito na sua máquina. Nenhum commit saiu daqui.' : s.usuario ? `@${s.usuario}, em commits ${s.repos.some((r) => r.nome.startsWith('privado-')) ? 'públicos e privados' : 'públicos'}.` : 'Um ano inteiro de commits.', 40, LARG), M, yAno + (o.nome ? 176 : 110), 54, { size: 40, op: 0.85 }) +
    barras;
  return moldura('capa', 'Capa', COR.cobalto, COR.branco, corpo);
}

function total(s: Stats, o: OpcoesCartao): Cartao {
  const n = fmt(s.total);
  const tamanho = ajustar(n, LARG, 400, 0.68);
  const pct = Math.round((s.dias / s.diasNoAno) * 100);
  const linhas = [
    `em ${fmt(s.dias)} ${s.dias === 1 ? 'dia' : 'dias'}, ${pct}% do ano`,
    `${fmt(s.nRepos)} ${s.nRepos === 1 ? 'projeto' : 'projetos'}${o.mostrarRepos && s.repos[0] ? `, o mais ativo: ${s.repos[0].nome}` : ''}`,
    `${s.mediaPorDiaAtivo.toFixed(1).replace('.', ',')} commits por dia em que você commitou`,
  ];
  const corpo =
    t(M, 160, 'Você fez', { size: 56, cor: COR.tinta }) +
    t(M - 8, 160 + tamanho * 0.86 + 40, n, { size: tamanho, peso: 800, cor: COR.tinta, ls: -tamanho * 0.03 }) +
    t(M, 160 + tamanho * 0.86 + 190, s.total === 1 ? 'commit' : 'commits', { size: 130, peso: 800, cor: COR.cobalto }) +
    linhas.map((l, i) => bloco(quebrar(l, 50, LARG), M, 160 + tamanho * 0.86 + 290 + i * 72, 58, { size: 50, cor: COR.tinta })).join('');
  return moldura('total', 'Total', COR.ouro, COR.tinta, corpo);
}

function horario(s: Stats): Cartao {
  const h = s.horaCampea;
  const max = Math.max(...s.horas, 1);
  const slot = LARG / 24;
  let barras = '';
  s.horas.forEach((n, i) => {
    const alt = Math.max(6, (n / max) * 270);
    barras += `<rect x="${M + i * slot + 4}" y="${1000 - alt}" width="${slot - 8}" height="${alt}" rx="6" fill="${i === h ? COR.ouro : COR.branco}"${i === h ? '' : ' opacity="0.4"'}/>`;
  });
  [0, 6, 12, 18].forEach((i) => { barras += t(M + i * slot + slot / 2, 1052, `${i}h`, { size: 30, anc: 'middle', op: 0.75 }); });
  const noite = s.madrugada > 0
    ? `${fmt(s.madrugada)} ${s.madrugada === 1 ? 'commit saiu' : 'commits saíram'} depois da meia-noite (${Math.round(s.madrugadaPct * 100)}%)`
    : 'Nenhum commit de madrugada. Você dorme.';
  const corpo =
    t(M, 160, 'Sua hora favorita de commitar', { size: 54 }) +
    t(M - 12, 520, `${pad(h)}h`, { size: 400, peso: 800, cor: COR.ouro, ls: -12 }) +
    t(M, 604, `${fmt(s.horas[h])} commits entre ${pad(h)}h e ${pad((h + 1) % 24)}h`, { size: 48 }) +
    barras +
    bloco(quebrar(noite, 42, LARG), M, 1124, 52, { size: 42, peso: 500 });
  return moldura('horario', 'Horário', COR.pinho, COR.branco, corpo);
}

function calendario(s: Stats): Cartao {
  const ano = s.ano;
  const maximo = Math.max(...Object.values(s.porDia), 1);
  const niveis = ['#D9DEEA', '#A9B4FF', '#7384FB', '#3F52F4', '#1D2BC4'];
  const passo = 31;
  const lado = 26;
  const colsBloco = 6;
  const larguraBloco = colsBloco * passo;
  const folgaX = (LARG - 4 * larguraBloco) / 3;
  let meses = '';
  for (let m = 0; m < 12; m++) {
    const bx = M + (m % 4) * (larguraBloco + folgaX);
    const by = 320 + Math.floor(m / 4) * 250;
    meses += t(bx, by - 14, MESES[m], { size: 30, peso: 800, cor: COR.tinta });
    const primeiro = new Date(Date.UTC(ano, m, 1));
    const deslocamento = primeiro.getUTCDay();
    const dias = new Date(Date.UTC(ano, m + 1, 0)).getUTCDate();
    for (let d = 1; d <= dias; d++) {
      const data = `${ano}-${pad(m + 1)}-${pad(d)}`;
      const n = s.porDia[data] || 0;
      const nivel = n === 0 ? 0 : Math.min(4, 1 + Math.floor((n / maximo) * 3.999));
      const col = Math.floor((d - 1 + deslocamento) / 7);
      const lin = (d - 1 + deslocamento) % 7;
      meses += `<rect x="${bx + col * passo}" y="${by + lin * passo}" width="${lado}" height="${lado}" rx="6" fill="${niveis[nivel]}"/>`;
    }
  }
  const dia = SEMANA[s.semanaCampea];
  const corpo =
    t(M, 170, 'Seu ano, dia a dia', { size: 72, peso: 800, cor: COR.tinta }) +
    t(M, 244, `${fmt(s.dias)} ${s.dias === 1 ? 'dia' : 'dias'} com commit`, { size: 46, cor: COR.tinta, op: 0.8 }) +
    meses +
    t(M, 1096, 'Seu dia da semana', { size: 38, cor: COR.tinta, op: 0.7 }) +
    t(M - 2, 1186, dia, { size: ajustar(dia, LARG, 84, 0.58), peso: 800, cor: COR.cobalto });
  return moldura('calendario', 'Calendário', COR.gelo, COR.tinta, corpo);
}

function sequencia(s: Stats): Cartao {
  const n = String(s.sequencia.dias);
  const tamanho = ajustar(n, LARG, 600, 0.68);
  const ini = formatarData(s.sequencia.inicio ?? `${s.ano}-01-01`).texto;
  const fim = formatarData(s.sequencia.fim ?? `${s.ano}-01-01`).texto;
  const corpo =
    t(M, 160, 'Sua maior sequência', { size: 56, cor: COR.tinta }) +
    t(M - 12, 160 + tamanho * 0.86 + 50, n, { size: tamanho, peso: 800, cor: COR.tinta, ls: -tamanho * 0.03 }) +
    t(M, 160 + tamanho * 0.86 + 170, s.sequencia.dias === 1 ? 'dia' : 'dias seguidos', { size: 104, peso: 800, cor: COR.tinta }) +
    (s.sequencia.dias > 1
      ? t(M, 160 + tamanho * 0.86 + 250, `de ${ini} a ${fim}`, { size: 52, cor: COR.tinta })
      : t(M, 160 + tamanho * 0.86 + 250, `em ${ini}`, { size: 52, cor: COR.tinta })) +
    (s.pausa.dias > 0 ? t(M, 160 + tamanho * 0.86 + 350, `E a pausa mais longa: ${s.pausa.dias} dias.`, { size: 46, cor: COR.tinta, op: 0.85 }) : '');
  return moldura('sequencia', 'Sequência', COR.rosa, COR.tinta, corpo);
}

function diaInsano(s: Stats): Cartao {
  const d = s.diaInsano ?? { data: `${s.ano}-01-01`, commits: 0, primeiro: '', ultimo: '', linhas: 0 };
  const f = formatarData(d.data);
  const n = fmt(d.commits);
  const tamanho = ajustar(n, LARG, 470, 0.68);
  const horarios = d.primeiro === d.ultimo ? `Tudo às ${d.primeiro}.` : `O primeiro às ${d.primeiro}, o último às ${d.ultimo}.`;
  const base = 160 + tamanho * 0.86;
  const linhasHorario = quebrar(horarios, 46, LARG);
  const yLinhas = base + 330 + (linhasHorario.length - 1) * 56 + 72;
  const corpo =
    t(M, 160, 'Seu dia mais insano', { size: 56 }) +
    t(M - 10, base + 50, n, { size: tamanho, peso: 800, cor: COR.ouro, ls: -tamanho * 0.03 }) +
    t(M, base + 150, d.commits === 1 ? 'commit em um dia só' : 'commits em um dia só', { size: 76, peso: 800 }) +
    t(M, base + 250, `${f.texto}, ${f.semana}`, { size: 54 }) +
    bloco(linhasHorario, M, base + 330, 56, { size: 46, op: 0.9 }) +
    (d.linhas > 0 ? t(M, yLinhas, `${fmt(d.linhas)} linhas mexidas`, { size: 46, op: 0.9 }) : '');
  return moldura('dia-insano', 'Dia mais insano', COR.violeta, COR.branco, corpo);
}

function palavras(s: Stats): Cartao {
  const c = s.contagens;
  const itens: [string, number][] = [['fix', c.fix], ['ajuste', c.ajuste]];
  if (c.wip > 0) itens.push(['wip', c.wip]);
  else if (c.corrige > 0) itens.push(['corrige', c.corrige]);
  const resumo = itens.map(([nome, n], i) =>
    t(M, 1056 + i * 58, `"${nome}" em ${fmt(n)} ${n === 1 ? 'commit' : 'commits'}`, { size: 44, cor: COR.tinta, peso: i < 2 ? 800 : 500 })).join('');
  let lista = '';
  if (s.palavras.length) {
    const max = s.palavras[0].n;
    s.palavras.slice(0, 5).forEach((p, i) => {
      const y = 330 + i * 146;
      const tamanho = ajustar(p.palavra, 640, 112, 0.56);
      lista += t(M, y, p.palavra, { size: tamanho, peso: 800, cor: COR.tinta, ls: -2 });
      lista += t(L - M, y, `${fmt(p.n)}×`, { size: 56, cor: COR.tinta, anc: 'end' });
      lista += `<rect x="${M}" y="${y + 34}" width="${Math.max(24, (p.n / max) * LARG)}" height="8" rx="4" fill="${COR.tinta}" opacity="0.85"/>`;
    });
  } else {
    lista = bloco(quebrar('As palavras ficaram de fora a seu pedido.', 56, LARG), M, 420, 70, { size: 56, cor: COR.tinta });
  }
  const corpo = t(M, 160, 'Suas palavras favoritas', { size: 56, cor: COR.tinta }) + lista + resumo;
  return moldura('palavras', 'Palavras', COR.tangerina, COR.tinta, corpo);
}

function linguagens(s: Stats): Cartao {
  const lista = s.idiomas.slice(0, 6);
  let linhas = '';
  lista.forEach((l, i) => {
    const y = 350 + i * 118;
    linhas += t(M, y, l.nome, { size: 56, peso: 800 });
    linhas += t(L - M, y, `${Math.max(1, Math.round(l.pct * 100))}%`, { size: 56, anc: 'end' });
    linhas += `<rect x="${M}" y="${y + 20}" width="${LARG}" height="28" rx="14" fill="#FFFFFF" opacity="0.12"/>`;
    linhas += `<rect x="${M}" y="${y + 20}" width="${Math.max(28, l.pct * LARG)}" height="28" rx="14" fill="${i === 0 ? COR.ouro : '#FFFFFF'}"${i === 0 ? '' : ' opacity="0.8"'}/>`;
  });
  if (!lista.length) linhas = t(M, 420, 'Sem código reconhecido neste ano.', { size: 52 });
  const corpo =
    t(M, 160, 'Onde você mais mexeu', { size: 56 }) +
    t(M, 220, s.linhasConhecidas ? 'em linhas alteradas, sem contar arquivos gerados' : 'em commits, pela linguagem de cada repositório', { size: 34, op: 0.7 }) +
    linhas +
    (s.linhasConhecidas
      ? t(M, 1120, `+${fmt(s.linhasAdd)} linhas escritas`, { size: 44 }) + t(M, 1178, `−${fmt(s.linhasDel)} apagadas`, { size: 44, op: 0.75 })
      : t(M, 1150, `${fmt(s.nRepos)} ${s.nRepos === 1 ? 'repositório' : 'repositórios'} com commit seu`, { size: 44 }));
  return moldura('linguagens', 'Linguagens', COR.tinta, COR.branco, corpo);
}

function desesperada(s: Stats, o: OpcoesCartao): Cartao {
  const indice = Math.min(Math.max(0, o.mensagem || 0), s.desesperadas.length - 1);
  const m = s.desesperadas[indice];
  let msg = m.msg.trim();
  if (msg.length > 120) msg = msg.slice(0, 117).trimEnd() + '…';
  const tamanho = msg.length > 70 ? 54 : msg.length > 40 ? 64 : 76;
  const linhas = quebrar(msg, tamanho, LARG, 0.54).slice(0, 5);
  const f = formatarData(m.data);
  const titulo = s.tipoMensagem === 'desespero' ? 'A mensagem mais desesperada' : 'A mensagem mais curta';
  const yTexto = 640;
  const corpo =
    t(M, 160, titulo, { size: 56, cor: COR.tinta }) +
    t(M - 10, 560, '“', { size: 520, peso: 800, cor: COR.rosa }) +
    bloco(linhas, M, yTexto, tamanho * 1.18, { size: tamanho, peso: 800, cor: COR.tinta }) +
    t(M, yTexto + (linhas.length - 1) * tamanho * 1.18 + 80, `${f.texto}, às ${m.hora}`, { size: 44, cor: COR.tinta, op: 0.75 });
  return moldura('mensagem', 'Mensagem', COR.gelo, COR.tinta, corpo);
}

function persona(s: Stats): Cartao {
  const p = s.persona;
  const tamanho = ajustar(p.titulo, LARG, 220, 0.6);
  const linhas = quebrar(p.texto, 48, LARG);
  const caixas = [
    [fmt(s.total), s.total === 1 ? 'commit' : 'commits'],
    [fmt(s.dias), 'dias ativos'],
    [fmt(s.sequencia.dias), 'dias seguidos'],
    [`${pad(s.horaCampea)}h`, 'hora favorita'],
  ];
  let grade = '';
  caixas.forEach(([n, rotulo], i) => {
    const x = M + (i % 2) * (LARG / 2 + 12);
    const y = 880 + Math.floor(i / 2) * 176;
    grade += `<rect x="${x}" y="${y}" width="${LARG / 2 - 12}" height="152" rx="28" fill="#FFFFFF" opacity="0.14"/>`;
    grade += t(x + 32, y + 80, n, { size: 76, peso: 800 });
    grade += t(x + 32, y + 126, rotulo, { size: 34, op: 0.85 });
  });
  const corpo =
    t(M, 160, `${s.ano}, no fim das contas, você é`, { size: 52 }) +
    t(M - 8, 160 + tamanho * 0.9 + 60, p.titulo, { size: tamanho, peso: 800, cor: COR.ouro, ls: -tamanho * 0.02 }) +
    bloco(linhas, M, 160 + tamanho * 0.9 + 150, 62, { size: 48 }) +
    grade;
  return moldura('persona', 'Perfil', COR.cobalto, COR.branco, corpo);
}

function sextou(s: Stats): Cartao {
  const n = fmt(s.sextou);
  const tamanho = ajustar(n, 520, 360, 0.68);
  const ult = s.sextaMaisTarde;
  // Terminal: o deploy mais tarde de uma sexta.
  const yT = 640;
  const linhasTerm = ult
    ? [
        ['$ git push origin main', COR.branco],
        [`  sexta, ${formatarData(ult.data).texto}, ${ult.hora}`, '#8B99FF'],
        ['  ✓ enviado. bom fim de semana?', '#5BE49B'],
      ]
    : [['$ git push origin main', COR.branco], ['  nada na sexta à tarde.', '#8B99FF'], ['  ✓ fim de semana em paz', '#5BE49B']];
  let term = `<rect x="${M}" y="${yT}" width="${LARG}" height="300" rx="28" fill="${COR.tinta}"/>`;
  [COR.rosa, COR.ouro, '#5BE49B'].forEach((c, i) => { term += `<circle cx="${M + 44 + i * 34}" cy="${yT + 40}" r="10" fill="${c}"/>`; });
  linhasTerm.forEach(([l, c], i) => { term += t(M + 40, yT + 118 + i * 62, l, { size: 40, cor: c, peso: i === 0 ? 800 : 500 }); });
  const veredito = s.sextou === 0
    ? 'Zero commits na sexta à tarde. O seu time agradece.'
    : s.sextou >= 20 ? 'Você não tem medo de nada.' : 'Coragem moderada. Respeito.';
  const corpo =
    t(M, 160, 'Deploy na sexta', { size: 72, peso: 800, cor: COR.tinta }) +
    t(M, 226, 'commits na sexta-feira depois das 16h', { size: 40, cor: COR.tinta, op: 0.8 }) +
    t(M - 10, 250 + tamanho * 0.86, n, { size: tamanho, peso: 800, cor: COR.tinta, ls: -tamanho * 0.03 }) +
    term +
    bloco(quebrar(veredito, 46, LARG), M, 1040, 56, { size: 46, peso: 800, cor: COR.tinta });
  return moldura('sextou', 'Deploy na sexta', COR.ouro, COR.tinta, corpo);
}

function feriado(s: Stats): Cartao {
  const n = fmt(s.feriadoTotal);
  const tamanho = ajustar(n, 520, 380, 0.68);
  let lista = '';
  s.feriados.slice(0, 4).forEach((f, i) => {
    const y = 760 + i * 92;
    lista += `<rect x="${M}" y="${y - 58}" width="${LARG}" height="76" rx="18" fill="#FFFFFF" opacity="${i === 0 ? 0.22 : 0.12}"/>`;
    lista += t(M + 28, y - 8, f.nome, { size: 40, peso: 800 });
    lista += t(L - M - 28, y - 8, `${fmt(f.n)} ${f.n === 1 ? 'commit' : 'commits'}`, { size: 38, anc: 'end' });
  });
  const corpo =
    t(M, 160, 'Commitou no feriado', { size: 72, peso: 800 }) +
    t(M, 226, 'feriados nacionais, Carnaval e Corpus Christi', { size: 38, op: 0.8 }) +
    t(M - 10, 250 + tamanho * 0.86, n, { size: tamanho, peso: 800, cor: COR.ouro, ls: -tamanho * 0.03 }) +
    t(M, 250 + tamanho * 0.86 + 90, s.feriadoTotal === 1 ? 'commit em dia de folga' : 'commits em dia de folga', { size: 52, peso: 800 }) +
    lista;
  return moldura('feriado', 'Feriados', COR.pinho, COR.branco, corpo);
}

function tipos(s: Stats): Cartao {
  const tp = s.tipos;
  const partes: [string, number, string, string][] = [
    ['criou', tp.criou, COR.cobalto, 'criando'],
    ['corrigiu', tp.corrigiu, COR.rosa, 'corrigindo'],
    ['ajustou', tp.ajustou, COR.ouro, 'ajustando'],
    ['outros', tp.outros, '#B8BFD0', 'outros'],
  ];
  const soma = partes.reduce((a, p) => a + p[1], 0) || 1;
  let x = M;
  let barra = '';
  partes.forEach(([, n, cor]) => {
    const w = (n / soma) * LARG;
    if (w > 0) barra += `<rect x="${x}" y="560" width="${w}" height="110" fill="${cor}"/>`;
    x += w;
  });
  barra = `<clipPath id="cl-tipos"><rect x="${M}" y="560" width="${LARG}" height="110" rx="28"/></clipPath><g clip-path="url(#cl-tipos)">${barra}</g>`;
  let legenda = '';
  partes.forEach(([, n, cor, rotulo], i) => {
    const lx = M + (i % 2) * (LARG / 2);
    const ly = 760 + Math.floor(i / 2) * 84;
    legenda += `<rect x="${lx}" y="${ly - 34}" width="34" height="34" rx="9" fill="${cor}"/>`;
    legenda += t(lx + 52, ly - 4, `${Math.round((n / soma) * 100)}% ${rotulo}`, { size: 42, peso: 800, cor: COR.tinta });
  });
  const titulo = tp.corrigiu > tp.criou ? 'Você consertou mais do que criou.' : tp.criou > tp.corrigiu * 1.5 ? 'Você criou muito mais do que consertou.' : 'Criou e consertou quase na mesma medida.';
  const linhas = quebrar(titulo, 76, LARG, 0.56);
  const maior = s.maiorCommit
    ? `Maior commit: ${fmt(s.maiorCommit.linhas)} linhas, em ${formatarData(s.maiorCommit.data).texto}`
    : '';
  const corpo =
    t(M, 160, 'Criou ou consertou?', { size: 56, cor: COR.tinta }) +
    bloco(linhas, M, 270, 84, { size: 76, peso: 800, cor: COR.tinta }) +
    barra + legenda +
    (maior ? bloco(quebrar(maior, 42, LARG), M, 1040, 52, { size: 42, cor: COR.tinta, op: 0.85 }) : '') +
    t(M, 1160, 'pelas palavras das mensagens: fix, corrige, feat, adiciona, ajuste…', { size: 30, cor: COR.tinta, op: 0.6 });
  return moldura('tipos', 'Criou ou consertou', COR.gelo, COR.tinta, corpo);
}

export function resumoDe(s: Stats, nome = s.nome): Resumo {
  return {
    nome: String(nome || s.usuario || '').slice(0, 40), usuario: s.usuario,
    total: s.total, dias: s.dias, sequencia: s.sequencia.dias,
    madrugadaPct: Math.round(s.madrugadaPct * 1000) / 1000, sextou: s.sextou, estrelas: s.estrelas,
  };
}

function versus(eu: Resumo, rival: Resumo): Cartao {
  const categorias: [string, number, number, (v: number) => string][] = [
    ['Commits', eu.total, rival.total, fmt],
    ['Dias ativos', eu.dias, rival.dias, fmt],
    ['Maior sequência', eu.sequencia, rival.sequencia, (v) => `${v} d`],
    ['Madrugada', eu.madrugadaPct, rival.madrugadaPct, (v) => `${Math.round(v * 100)}%`],
    ['Deploy na sexta', eu.sextou, rival.sextou, fmt],
  ];
  if (eu.estrelas !== null && rival.estrelas !== null) categorias.push(['Estrelas', eu.estrelas, rival.estrelas, fmt]);
  let placarEu = 0;
  let placarRival = 0;
  let linhas = '';
  const meio = L / 2;
  const passo = categorias.length > 5 ? 104 : 118;
  categorias.forEach(([rotulo, a, b, f], i) => {
    const y = 540 + i * passo;
    if (a > b) placarEu++;
    else if (b > a) placarRival++;
    linhas += t(meio, y - 44, rotulo, { size: 32, anc: 'middle', op: 0.75 });
    linhas += t(M, y + 6, f(a), { size: 58, peso: 800, cor: a >= b ? COR.ouro : COR.branco });
    linhas += t(L - M, y + 6, f(b), { size: 58, peso: 800, cor: b >= a ? COR.ouro : COR.branco, anc: 'end' });
    linhas += `<rect x="${M}" y="${y + 24}" width="${LARG}" height="3" fill="#FFFFFF" opacity="0.18"/>`;
  });
  const nomeEu = eu.usuario ? `@${eu.usuario}` : eu.nome || 'Você';
  const nomeRival = rival.usuario ? `@${rival.usuario}` : rival.nome || 'Rival';
  const ganhou = placarEu > placarRival ? nomeEu : placarRival > placarEu ? nomeRival : null;
  const corpo =
    t(M, 150, 'Versus', { size: 56 }) +
    t(M, 262, nomeEu, { size: ajustar(nomeEu, LARG / 2 - 30, 76, 0.58), peso: 800 }) +
    t(L - M, 262, nomeRival, { size: ajustar(nomeRival, LARG / 2 - 30, 76, 0.58), peso: 800, anc: 'end' }) +
    t(meio, 410, `${placarEu} × ${placarRival}`, { size: 150, peso: 800, cor: COR.ouro, anc: 'middle' }) +
    linhas +
    bloco(quebrar(ganhou ? `${ganhou} levou o ano.` : 'Empate técnico.', 50, LARG), M, 1176, 58, { size: 50, peso: 800 });
  return moldura('versus', 'Versus', COR.violeta, COR.branco, corpo);
}

export function renderCartoes(stats: Stats, opcoes: Partial<OpcoesCartao> = {}): Cartao[] {
  const o: OpcoesCartao = { nome: stats.nome || '', mostrarRepos: false, mensagem: 0, rival: null, ...opcoes };
  o.nome = String(o.nome || '').trim().slice(0, 40);
  if (!stats.total) return [];
  const cartoes = [
    capa(stats, o), total(stats, o), horario(stats), calendario(stats),
    sequencia(stats), diaInsano(stats), sextou(stats),
  ];
  if (stats.feriadoTotal > 0) cartoes.push(feriado(stats));
  if (stats.palavras.length) cartoes.push(palavras(stats));
  cartoes.push(tipos(stats), linguagens(stats));
  if (o.mensagem !== -1 && stats.desesperadas.length) cartoes.push(desesperada(stats, o));
  cartoes.push(persona(stats));
  if (o.rival) cartoes.push(versus(resumoDe(stats, o.nome), o.rival));
  return cartoes;
}
