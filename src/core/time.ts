import { COR, L, LARG, M, ajustar, fmt, moldura, t } from './render';
import { avatarSvg, coroa, type Lado } from './versus';
import { nivel, xpDe } from './nivel';
import type { Cartao, Stats } from './tipos';

// Ranking de 2 a 5 perfis: pódio, campeões de cada categoria e a tabela final.

const nomeDe = (s: Stats): string => (s.usuario ? `@${s.usuario}` : s.nome || 'Você');

export function ordenarTime(lados: Lado[]): Lado[] {
  return [...lados].sort((a, b) => xpDe(b.stats) - xpDe(a.stats) || b.stats.total - a.stats.total);
}

function capa(lados: Lado[]): Cartao {
  const n = lados.length;
  const r = n <= 3 ? 110 : 88;
  const passo = LARG / n;
  let fotos = '';
  lados.forEach((l, i) => {
    const cx = M + passo * i + passo / 2;
    const cy = 560 + (i % 2) * 150;
    fotos += avatarSvg(l, cx, cy, r, `tc-${i}`, [COR.ouro, COR.rosa, COR.verdeClaro, COR.branco, COR.tangerina][i]);
    fotos += t(cx, cy + r + 52, nomeDe(l.stats), { size: ajustar(nomeDe(l.stats), passo - 16, 32, 0.56), peso: 800, anc: 'middle' });
  });
  const corpo =
    t(M, 160, 'O ranking do time', { size: 76, peso: 800 }) +
    t(M, 232, `${n} perfis, um ano inteiro, um campeão.`, { size: 40, op: 0.85 }) +
    fotos +
    t(M, 1150, 'Quem levou o troféu? Os commits decidem.', { size: ajustar('Quem levou o troféu? Os commits decidem.', LARG, 44, 0.56), peso: 800 });
  return moldura('time-capa', 'Capa do time', COR.cobalto, COR.branco, corpo);
}

function podio(ordem: Lado[]): Cartao {
  // 2º à esquerda, 1º no meio, 3º à direita.
  const lugares = [1, 0, 2].filter((i) => i < ordem.length);
  const largura = 270;
  const alturas = [380, 280, 200];
  const base = 1130;
  let desenho = '';
  lugares.forEach((pos, k) => {
    const l = ordem[pos];
    const x = L / 2 + (k - (lugares.length - 1) / 2) * (largura + 26) - largura / 2;
    const h = alturas[pos];
    const cx = x + largura / 2;
    const cor = [COR.ouro, '#D7DCE8', '#E39B5B'][pos];
    desenho += `<rect x="${x}" y="${base - h}" width="${largura}" height="${h}" rx="18" fill="${cor}"/>`;
    desenho += t(cx, base - h + 120, `${pos + 1}º`, { size: 110, peso: 800, cor: COR.tinta, anc: 'middle' });
    desenho += t(cx, base - h + 170, `${fmt(xpDe(l.stats))} XP`, { size: 32, peso: 800, cor: COR.tinta, anc: 'middle' });
    const r = pos === 0 ? 92 : 76;
    const cy = base - h - r - 70;
    desenho += avatarSvg(l, cx, cy, r, `tp-${pos}`, cor);
    if (pos === 0) desenho += coroa(cx, cy - r - 86, 104);
    desenho += t(cx, base - h - 26, nomeDe(l.stats), { size: ajustar(nomeDe(l.stats), largura, 32, 0.56), peso: 800, anc: 'middle' });
  });
  const corpo = t(M, 150, 'O pódio', { size: 76, peso: 800 }) + t(M, 214, 'pela experiência do ano: commits, dias, sequência e conquistas', { size: 32, op: 0.8 }) + desenho;
  return moldura('time-podio', 'Pódio', COR.violeta, COR.branco, corpo);
}

interface Categoria { rotulo: string; valor: (s: Stats) => number; texto: (v: number) => string }

const CATEGORIAS: Categoria[] = [
  { rotulo: 'Mais commits', valor: (s) => s.total, texto: fmt },
  { rotulo: 'Mais dias ativos', valor: (s) => s.dias, texto: fmt },
  { rotulo: 'Maior sequência', valor: (s) => s.sequencia.dias, texto: (v) => `${v} dias` },
  { rotulo: 'Coruja do time', valor: (s) => s.madrugadaPct, texto: (v) => `${Math.round(v * 100)}% de madrugada` },
  { rotulo: 'Deploy na sexta', valor: (s) => s.sextou, texto: (v) => `${fmt(v)} commits` },
  { rotulo: 'Mais estrelas', valor: (s) => s.estrelas ?? -1, texto: fmt },
];

function categorias(lados: Lado[]): Cartao {
  let linhas = '';
  let y = 330;
  CATEGORIAS.forEach((c, i) => {
    if (c.rotulo === 'Mais estrelas' && lados.some((l) => l.stats.estrelas === null)) return;
    const campeao = lados.reduce((a, b) => (c.valor(b.stats) > c.valor(a.stats) ? b : a));
    linhas += `<rect x="${M}" y="${y - 62}" width="${LARG}" height="120" rx="24" fill="${COR.tinta}" opacity="${i % 2 ? 0.08 : 0.14}"/>`;
    linhas += avatarSvg(campeao, M + 62, y - 2, 40, `tcat-${i}`, COR.tinta);
    linhas += t(M + 128, y - 14, c.rotulo, { size: 30, cor: COR.tinta, op: 0.75 });
    linhas += t(M + 128, y + 30, nomeDe(campeao.stats), { size: ajustar(nomeDe(campeao.stats), 400, 40, 0.56), peso: 800, cor: COR.tinta });
    linhas += t(L - M - 28, y + 12, c.texto(c.valor(campeao.stats)), { size: ajustar(c.texto(c.valor(campeao.stats)), 300, 38, 0.56), peso: 800, cor: COR.tinta, anc: 'end' });
    y += 140;
  });
  const corpo = t(M, 150, 'Campeões de cada categoria', { size: ajustar('Campeões de cada categoria', LARG, 64, 0.58), peso: 800, cor: COR.tinta }) + linhas;
  return moldura('time-categorias', 'Categorias', COR.ouro, COR.tinta, corpo);
}

function tabela(ordem: Lado[]): Cartao {
  const maior = Math.max(1, ...ordem.map((l) => xpDe(l.stats)));
  let linhas = '';
  ordem.forEach((l, i) => {
    const y = 330 + i * 168;
    const n = nivel(l.stats);
    linhas += t(M, y + 22, `${i + 1}`, { size: 72, peso: 800, cor: i === 0 ? COR.ouro : COR.branco });
    linhas += avatarSvg(l, M + 130, y, 50, `tt-${i}`, i === 0 ? COR.ouro : '#FFFFFF66');
    linhas += t(M + 204, y - 8, nomeDe(l.stats), { size: ajustar(nomeDe(l.stats), 420, 40, 0.56), peso: 800 });
    linhas += t(M + 204, y + 34, n.titulo, { size: 28, op: 0.8 });
    linhas += t(L - M, y + 4, `${fmt(xpDe(l.stats))} XP`, { size: 36, peso: 800, anc: 'end', cor: i === 0 ? COR.ouro : COR.branco });
    linhas += `<rect x="${M + 204}" y="${y + 56}" width="${LARG - 204}" height="12" rx="6" fill="#FFFFFF" opacity="0.12"/>`;
    linhas += `<rect x="${M + 204}" y="${y + 56}" width="${Math.max(12, (xpDe(l.stats) / maior) * (LARG - 204))}" height="12" rx="6" fill="${i === 0 ? COR.ouro : '#FFFFFF'}"/>`;
  });
  const campeao = ordem[0];
  const corpo =
    t(M, 150, 'Classificação final', { size: 72, peso: 800 }) +
    linhas +
    t(M, 1196, `${nomeDe(campeao.stats)} é o MVP do time`, { size: ajustar(`${nomeDe(campeao.stats)} é o MVP do time`, LARG, 56, 0.58), peso: 800, cor: COR.ouro });
  return moldura('time-tabela', 'Classificação', COR.tinta, COR.branco, corpo);
}

export function renderTime(lados: Lado[]): Cartao[] {
  if (lados.length < 2) return [];
  const ordem = ordenarTime(lados);
  return [capa(lados), categorias(lados), podio(ordem), tabela(ordem)];
}
