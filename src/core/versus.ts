import { A, COR, L, LARG, M, ajustar, bloco, fmt, moldura, pad, quebrar, t } from './render';
import type { Cartao, Stats } from './tipos';

// Cartões de um perfil contra o outro, com a foto dos dois.

export interface Lado {
  stats: Stats;
  /** Foto já convertida em data URL (para o PNG não depender da rede). */
  avatar: string | null;
}

export interface Placar {
  categorias: { rotulo: string; a: number; b: number; texto: (v: number) => string }[];
  pontosA: number;
  pontosB: number;
  vencedor: 'a' | 'b' | null;
}

const nomeDe = (s: Stats): string => (s.usuario ? `@${s.usuario}` : s.nome || 'Você');

export function placar(a: Stats, b: Stats): Placar {
  const categorias: Placar['categorias'] = [
    { rotulo: 'Commits', a: a.total, b: b.total, texto: fmt },
    { rotulo: 'Dias ativos', a: a.dias, b: b.dias, texto: fmt },
    { rotulo: 'Maior sequência', a: a.sequencia.dias, b: b.sequencia.dias, texto: (v) => `${v} d` },
    { rotulo: 'Madrugada', a: a.madrugadaPct, b: b.madrugadaPct, texto: (v) => `${Math.round(v * 100)}%` },
    { rotulo: 'Deploy na sexta', a: a.sextou, b: b.sextou, texto: fmt },
  ];
  if (a.estrelas !== null && b.estrelas !== null) categorias.push({ rotulo: 'Estrelas', a: a.estrelas, b: b.estrelas, texto: fmt });
  let pontosA = 0;
  let pontosB = 0;
  for (const c of categorias) {
    if (c.a > c.b) pontosA++;
    else if (c.b > c.a) pontosB++;
  }
  return { categorias, pontosA, pontosB, vencedor: pontosA > pontosB ? 'a' : pontosB > pontosA ? 'b' : null };
}

function iniciais(s: Stats): string {
  return (s.usuario || s.nome || '?').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
}

// Foto redonda; sem foto, as iniciais.
export function avatarSvg(lado: Lado, cx: number, cy: number, r: number, id: string, anel: string): string {
  const seguro = lado.avatar && /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(lado.avatar) ? lado.avatar : null;
  const miolo = seguro
    ? `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><image href="${seguro}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/>`
    : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COR.tinta}"/>` + t(cx, cy + r * 0.32, iniciais(lado.stats), { size: r * 0.9, peso: 800, anc: 'middle' });
  return miolo + `<circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="none" stroke="${anel}" stroke-width="12"/>`;
}

export function coroa(cx: number, y: number, larg: number, cor: string = COR.ouro): string {
  const h = larg * 0.62;
  const x = cx - larg / 2;
  return `<path d="M${x} ${y + h} L${x} ${y + h * 0.25} L${x + larg * 0.27} ${y + h * 0.58} L${cx} ${y} L${x + larg * 0.73} ${y + h * 0.58} L${x + larg} ${y + h * 0.25} L${x + larg} ${y + h} Z" fill="${cor}" stroke="${COR.tinta}" stroke-width="5" stroke-linejoin="round"/>`;
}

function duelo(id: string, titulo: string, bg: string, fg: string, a: Lado, b: Lado, valorA: number, valorB: number, texto: (v: number) => string, subtitulo: string, frase: string): Cartao {
  const meio = L / 2;
  // Destaque que contrasta com o fundo (dourado some no amarelo e no laranja).
  const destaque = bg === COR.ouro ? COR.cobalto : bg === COR.rosa || bg === COR.tangerina ? COR.branco : COR.ouro;
  const venceA = valorA > valorB;
  const venceB = valorB > valorA;
  const r = 110;
  const yAv = 450;
  const corA = venceA ? destaque : fg === COR.branco ? '#FFFFFF55' : '#15152B44';
  const corB = venceB ? destaque : fg === COR.branco ? '#FFFFFF55' : '#15152B44';
  const maior = Math.max(valorA, valorB, 1);
  const barra = (v: number, x: number, vence: boolean): string => {
    const h = Math.max(14, (v / maior) * 190);
    return `<rect x="${x}" y="${1100 - h}" width="150" height="${h}" rx="22" fill="${vence ? destaque : fg}" opacity="${vence ? 1 : 0.3}"/>`;
  };
  const tamA = ajustar(texto(valorA), LARG / 2 - 30, 150, 0.62);
  const tamB = ajustar(texto(valorB), LARG / 2 - 30, 150, 0.62);
  const corpo =
    t(M, 150, titulo, { size: 60, peso: 800, cor: fg }) +
    t(M, 210, subtitulo, { size: 36, cor: fg, op: 0.75 }) +
    avatarSvg(a, M + r + 10, yAv, r, `${id}-a`, corA) +
    avatarSvg(b, L - M - r - 10, yAv, r, `${id}-b`, corB) +
    (venceA ? coroa(M + r + 10, yAv - r - 84, 104, destaque) : '') +
    (venceB ? coroa(L - M - r - 10, yAv - r - 84, 104, destaque) : '') +
    t(meio, yAv + 26, 'vs', { size: 72, peso: 800, cor: fg, anc: 'middle', op: 0.5 }) +
    t(M, 640 + tamA * 0.8, texto(valorA), { size: tamA, peso: 800, cor: venceA ? destaque : fg }) +
    t(L - M, 640 + tamB * 0.8, texto(valorB), { size: tamB, peso: 800, cor: venceB ? destaque : fg, anc: 'end' }) +
    t(M, 640 + Math.max(tamA, tamB) * 0.8 + 56, nomeDe(a.stats), { size: ajustar(nomeDe(a.stats), LARG / 2 - 30, 40, 0.56), cor: fg, op: 0.85 }) +
    t(L - M, 640 + Math.max(tamA, tamB) * 0.8 + 56, nomeDe(b.stats), { size: ajustar(nomeDe(b.stats), LARG / 2 - 30, 40, 0.56), cor: fg, op: 0.85, anc: 'end' }) +
    barra(valorA, meio - 175, venceA) + barra(valorB, meio + 25, venceB) +
    fraseFinal(frase, fg);
  return moldura(id, titulo, bg, fg, corpo);
}

// Frase de baixo, subindo quando quebra em duas linhas para não encostar no rodapé.
function fraseFinal(frase: string, cor: string): string {
  const linhas = quebrar(frase, 44, LARG).slice(0, 2);
  return bloco(linhas, M, 1196 - (linhas.length - 1) * 52, 52, { size: 44, peso: 800, cor });
}

function quemVence(a: Stats, b: Stats, va: number, vb: number, ganhou: string, empate: string): string {
  if (va === vb) return empate;
  return ganhou.replace('{v}', nomeDe(va > vb ? a : b)).replace('{p}', nomeDe(va > vb ? b : a));
}

function capaVersus(a: Lado, b: Lado): Cartao {
  const meio = L / 2;
  const corpo =
    `<path d="M0 0 L${L * 0.62} 0 L${L * 0.38} ${A} L0 ${A} Z" fill="${COR.cobalto}"/>` +
    `<path d="M${L * 0.62} 0 L${L} 0 L${L} ${A} L${L * 0.38} ${A} Z" fill="${COR.rosa}"/>` +
    t(M, 150, `${a.stats.ano}, frente a frente`, { size: 52 }) +
    avatarSvg(a, M + 140, 400, 140, 'capa-a', COR.branco) +
    t(M + 310, 418, nomeDe(a.stats), { size: ajustar(nomeDe(a.stats), LARG - 330, 58, 0.56), peso: 800 }) +
    t(meio, 728, 'VS', { size: 200, peso: 800, cor: COR.ouro, anc: 'middle', ls: -6 }) +
    avatarSvg(b, L - M - 140, 960, 140, 'capa-b', COR.branco) +
    t(L - M - 310, 978, nomeDe(b.stats), { size: ajustar(nomeDe(b.stats), LARG - 330, 58, 0.56), peso: 800, anc: 'end' }) +
    t(M, 1196, 'Quem levou o ano? Os commits decidem.', { size: ajustar('Quem levou o ano? Os commits decidem.', LARG, 44, 0.56), peso: 800 });
  return moldura('vs-capa', 'Capa do versus', COR.violeta, COR.branco, corpo);
}

function horarios(a: Lado, b: Lado): Cartao {
  const meio = L / 2;
  const coluna = (s: Stats, x: number, anc: 'start' | 'end'): string =>
    t(x, 640, `${pad(s.horaCampea)}h`, { size: 210, peso: 800, cor: COR.ouro, anc }) +
    t(x, 712, 'hora favorita', { size: 38, anc, op: 0.8 }) +
    t(x, 820, `${Math.round(s.madrugadaPct * 100)}%`, { size: 90, peso: 800, anc }) +
    t(x, 870, 'depois da meia-noite', { size: 34, anc, op: 0.8 });
  const corujaA = a.stats.madrugadaPct;
  const corujaB = b.stats.madrugadaPct;
  const frase = corujaA === corujaB ? 'Os dois dormem na mesma hora.' : `${nomeDe(corujaA > corujaB ? a.stats : b.stats)} é a coruja da dupla.`;
  const corpo =
    t(M, 150, 'Relógio biológico', { size: 60, peso: 800 }) +
    avatarSvg(a, M + 70, 300, 64, 'hr-a', COR.branco) +
    avatarSvg(b, L - M - 70, 300, 64, 'hr-b', COR.branco) +
    `<rect x="${meio - 2}" y="420" width="4" height="480" fill="#FFFFFF" opacity="0.2"/>` +
    coluna(a.stats, M, 'start') + coluna(b.stats, L - M, 'end') +
    bloco(quebrar(frase, 48, LARG), M, 1120, 58, { size: 48, peso: 800 });
  return moldura('vs-horario', 'Relógio biológico', COR.pinho, COR.branco, corpo);
}

function estilos(a: Lado, b: Lado): Cartao {
  const bloco2 = (s: Stats, x: number, anc: 'start' | 'end'): string => {
    const lang = s.idiomas[0]?.nome || 'sem linguagem';
    return t(x, 560, 'linguagem do ano', { size: 34, anc, cor: COR.tinta, op: 0.7 }) +
      t(x, 640, lang, { size: ajustar(lang, LARG / 2 - 20, 76, 0.58), peso: 800, anc, cor: COR.tinta }) +
      t(x, 760, 'perfil', { size: 34, anc, cor: COR.tinta, op: 0.7 }) +
      t(x, 836, s.persona.titulo, { size: ajustar(s.persona.titulo, LARG / 2 - 20, 70, 0.6), peso: 800, anc, cor: COR.cobalto });
  };
  const igual = a.stats.persona.id === b.stats.persona.id;
  const corpo =
    t(M, 150, 'Estilo de jogo', { size: 60, peso: 800, cor: COR.tinta }) +
    avatarSvg(a, M + 100, 360, 92, 'es-a', COR.cobalto) +
    avatarSvg(b, L - M - 100, 360, 92, 'es-b', COR.rosa) +
    bloco2(a.stats, M, 'start') + bloco2(b.stats, L - M, 'end') +
    bloco(quebrar(igual ? 'Mesmo perfil, estilos parecidos. Rivalidade de espelho.' : 'Perfis diferentes. Cada um vence do seu jeito.', 46, LARG), M, 1090, 56, { size: 46, peso: 800, cor: COR.tinta });
  return moldura('vs-estilo', 'Estilo de jogo', COR.gelo, COR.tinta, corpo);
}

function resultado(a: Lado, b: Lado, p: Placar): Cartao {
  const meio = L / 2;
  const venc = p.vencedor === 'a' ? a : p.vencedor === 'b' ? b : null;
  let linhas = '';
  p.categorias.forEach((c, i) => {
    const y = 760 + i * 66;
    linhas += t(meio, y, c.rotulo, { size: 30, anc: 'middle', op: 0.75 });
    linhas += t(M, y, c.texto(c.a), { size: 40, peso: 800, cor: c.a > c.b ? COR.ouro : COR.branco });
    linhas += t(L - M, y, c.texto(c.b), { size: 40, peso: 800, cor: c.b > c.a ? COR.ouro : COR.branco, anc: 'end' });
  });
  const centro = venc
    ? avatarSvg(venc, meio, 430, 160, 'res-v', COR.ouro) + coroa(meio, 140, 190)
    : avatarSvg(a, meio - 120, 440, 130, 'res-a', COR.ouro) + avatarSvg(b, meio + 120, 440, 130, 'res-b', COR.ouro);
  const titulo = venc ? `${nomeDe(venc.stats)} levou o ano` : 'Empate técnico';
  const corpo =
    centro +
    t(meio, 680, `${p.pontosA} × ${p.pontosB}`, { size: 86, peso: 800, cor: COR.ouro, anc: 'middle' }) +
    linhas +
    t(meio, 1206, titulo, { size: ajustar(titulo, LARG, 64, 0.58), peso: 800, anc: 'middle' });
  return moldura('vs-resultado', 'Resultado', COR.tinta, COR.branco, corpo);
}

// ---------- Projetos frente a frente ----------

const METADE = LARG / 2 - 36;

function obraPrimaVs(a: Lado, b: Lado): Cartao | null {
  const oa = a.stats.projetos?.obraPrima;
  const ob = b.stats.projetos?.obraPrima;
  if (!oa || !ob) return null;
  const coluna = (o: NonNullable<typeof oa>, x: number, anc: 'start' | 'end', vence: boolean): string =>
    t(x, 600, o.nome, { size: ajustar(o.nome, METADE, 64, 0.6), peso: 800, anc, cor: vence ? COR.ouro : COR.branco }) +
    t(x, 670, `${fmt(o.commits)} commits`, { size: 44, peso: 800, anc }) +
    t(x, 730, o.linguagem || 'sem linguagem', { size: 34, anc, op: 0.8 }) +
    t(x, 790, o.estrelas ? `★ ${fmt(o.estrelas)}` : 'sem estrelas ainda', { size: 34, anc, op: 0.8 });
  const va = oa.commits + oa.estrelas * 3;
  const vb = ob.commits + ob.estrelas * 3;
  const frase = va === vb ? 'Duas obras-primas do mesmo tamanho. Empate técnico.' : `${nomeDe(va > vb ? a.stats : b.stats)} construiu o maior castelo do ano.`;
  const corpo =
    t(M, 150, 'Obra-prima contra obra-prima', { size: ajustar('Obra-prima contra obra-prima', LARG, 60, 0.58), peso: 800 }) +
    t(M, 210, 'o projeto em que cada um mais trabalhou', { size: 34, op: 0.75 }) +
    avatarSvg(a, M + 80, 380, 74, 'op-a', va >= vb ? COR.ouro : '#FFFFFF55') +
    avatarSvg(b, L - M - 80, 380, 74, 'op-b', vb >= va ? COR.ouro : '#FFFFFF55') +
    t(L / 2, 400, 'vs', { size: 64, peso: 800, anc: 'middle', op: 0.5 }) +
    `<rect x="${L / 2 - 2}" y="520" width="4" height="300" fill="#FFFFFF" opacity="0.2"/>` +
    coluna(oa, M, 'start', va > vb) + coluna(ob, L - M, 'end', vb > va) +
    fraseFinal(frase, COR.branco);
  return moldura('vs-obra-prima', 'Obra-prima contra obra-prima', COR.violeta, COR.branco, corpo);
}

// Quantas obras paradas cada um tem: abandonado, obra parada e o cemitério.
function obrasParadas(s: Stats): { pontos: number; itens: string[] } {
  const p = s.projetos;
  if (!p) return { pontos: 0, itens: [] };
  const itens: string[] = [];
  let pontos = 0;
  if (p.obraParada) { itens.push(`Obra parada: ${p.obraParada.nome}`); pontos += 2; }
  if (p.abandonado) { itens.push(`Abandonou: ${p.abandonado.nome}`); pontos += 2; }
  if (p.cemiterio) { itens.push(`Cemitério: ${p.cemiterio.quantos} repositórios`); pontos += p.cemiterio.quantos; }
  if (p.fenix) itens.push(`Fênix: ${p.fenix.nome}`);
  if (p.bombeiro) itens.push(`Bombeiro: ${p.bombeiro.nome}`);
  return { pontos, itens };
}

function canteiroVs(a: Lado, b: Lado): Cartao | null {
  if (!a.stats.projetos || !b.stats.projetos) return null;
  const ca = obrasParadas(a.stats);
  const cb = obrasParadas(b.stats);
  if (!ca.itens.length && !cb.itens.length) return null;
  const lista = (itens: string[], x: number, anc: 'start' | 'end'): string =>
    (itens.length ? itens.slice(0, 5) : ['Nenhuma obra parada.', 'Mestre de obras exemplar.']).map((txt, i) =>
      t(x, 560 + i * 66, txt, { size: ajustar(txt, METADE, 32, 0.54), peso: i === 0 ? 800 : 600, anc, cor: COR.tinta, op: itens.length ? 1 : 0.7 })).join('');
  const frase = ca.pontos === cb.pontos
    ? 'Canteiros do mesmo tamanho. Ninguém pode apontar o dedo.'
    : `${nomeDe(ca.pontos > cb.pontos ? a.stats : b.stats)} tem mais obra parada. Chamem o mestre de obras.`;
  const corpo =
    t(M, 150, 'Quem tem mais obra parada', { size: ajustar('Quem tem mais obra parada', LARG, 60, 0.58), peso: 800, cor: COR.tinta }) +
    t(M, 210, 'projetos abandonados, parados e enterrados', { size: 34, cor: COR.tinta, op: 0.75 }) +
    avatarSvg(a, M + 74, 380, 68, 'cv-a', COR.tinta) +
    avatarSvg(b, L - M - 74, 380, 68, 'cv-b', COR.tinta) +
    t(M + 170, 400, `${ca.itens.length}`, { size: 72, peso: 800, cor: COR.tinta }) +
    t(L - M - 170, 400, `${cb.itens.length}`, { size: 72, peso: 800, cor: COR.tinta, anc: 'end' }) +
    `<rect x="${L / 2 - 2}" y="510" width="4" height="360" fill="${COR.tinta}" opacity="0.2"/>` +
    lista(ca.itens, M, 'start') + lista(cb.itens, L - M, 'end') +
    fraseFinal(frase, COR.tinta);
  return moldura('vs-canteiro', 'Quem tem mais obra parada', COR.ouro, COR.tinta, corpo);
}

function stackVs(a: Lado, b: Lado): Cartao | null {
  const pa = a.stats.projetos;
  const pb = b.stats.projetos;
  if (!pa?.stackAmor || !pb?.stackAmor) return null;
  const coluna = (p: NonNullable<typeof pa>, x: number, anc: 'start' | 'end'): string =>
    t(x, 540, 'a do coração', { size: 30, peso: 800, anc, cor: COR.rosa }) +
    t(x, 610, p.stackAmor!.nome, { size: ajustar(p.stackAmor!.nome, METADE, 64, 0.6), peso: 800, anc }) +
    t(x, 660, p.stackAmor!.fato, { size: ajustar(p.stackAmor!.fato, METADE - 20, 30, 0.54), anc, op: 0.8 }) +
    t(x, 770, 'a da dor de cabeça', { size: 30, peso: 800, anc, cor: COR.tangerina }) +
    t(x, 840, p.stackDor?.nome || 'nenhuma', { size: ajustar(p.stackDor?.nome || 'nenhuma', METADE, 64, 0.6), peso: 800, anc, op: p.stackDor ? 1 : 0.5 }) +
    t(x, 890, p.stackDor ? p.stackDor.fato.replace(' consertando algo', ' de conserto') : 'paz total com o código', { size: ajustar(p.stackDor ? p.stackDor.fato.replace(' consertando algo', ' de conserto') : 'paz total com o código', METADE - 20, 30, 0.54), anc, op: 0.8 });
  const mesma = pa.stackAmor.nome === pb.stackAmor.nome;
  const frase = mesma ? `Os dois são casados com ${pa.stackAmor.nome}. Rivalidade em família.` : `${pa.stackAmor.nome} contra ${pb.stackAmor.nome}. Essa discussão não acaba no ano que vem.`;
  const corpo =
    t(M, 150, 'Stack contra stack', { size: 60, peso: 800 }) +
    t(M, 210, 'com quem cada um namorou e brigou', { size: 34, op: 0.75 }) +
    avatarSvg(a, M + 66, 370, 60, 'sv-a', COR.rosa) +
    avatarSvg(b, L - M - 66, 370, 60, 'sv-b', COR.rosa) +
    `<rect x="${L / 2 - 2}" y="500" width="4" height="410" fill="#FFFFFF" opacity="0.2"/>` +
    coluna(pa, M, 'start') + coluna(pb, L - M, 'end') +
    fraseFinal(frase, COR.branco);
  return moldura('vs-stack', 'Stack contra stack', COR.tinta, COR.branco, corpo);
}

export function renderVersus(a: Lado, b: Lado): Cartao[] {
  if (!a.stats.total && !b.stats.total) return [];
  const sa = a.stats;
  const sb = b.stats;
  const p = placar(sa, sb);
  const cartoes = [
    capaVersus(a, b),
    duelo('vs-commits', 'Commits', COR.ouro, COR.tinta, a, b, sa.total, sb.total, fmt, `em ${sa.ano}`,
      quemVence(sa, sb, sa.total, sb.total, '{v} commitou mais.', 'Empate no commit a commit.')),
    duelo('vs-dias', 'Dias ativos', COR.cobalto, COR.branco, a, b, sa.dias, sb.dias, fmt, 'dias com pelo menos um commit',
      quemVence(sa, sb, sa.dias, sb.dias, '{v} apareceu mais vezes.', 'Mesma frequência. Assustador.')),
    duelo('vs-sequencia', 'Maior sequência', COR.rosa, COR.tinta, a, b, sa.sequencia.dias, sb.sequencia.dias, (v) => `${v}`, 'dias seguidos com commit',
      quemVence(sa, sb, sa.sequencia.dias, sb.sequencia.dias, '{v} não larga o teclado.', 'Mesma constância.')),
    horarios(a, b),
    duelo('vs-sextou', 'Deploy na sexta', COR.tangerina, COR.tinta, a, b, sa.sextou, sb.sextou, fmt, 'commits na sexta depois das 16h',
      quemVence(sa, sb, sa.sextou, sb.sextou, '{v} gosta de viver perigosamente.', 'A mesma coragem de sexta.')),
  ];
  if (sa.estrelas !== null && sb.estrelas !== null) {
    cartoes.push(duelo('vs-estrelas', 'Estrelas', COR.violeta, COR.branco, a, b, sa.estrelas, sb.estrelas, fmt, 'nos repositórios de cada um',
      quemVence(sa, sb, sa.estrelas, sb.estrelas, '{v} tem mais fãs.', 'Fama dividida.')));
  }
  cartoes.push(...[obraPrimaVs(a, b), canteiroVs(a, b), stackVs(a, b)].filter((c): c is Cartao => Boolean(c)));
  cartoes.push(estilos(a, b), resultado(a, b, p));
  return cartoes;
}

