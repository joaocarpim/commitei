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

// ---------- Cartões extras do squad ----------

const CORES = [COR.ouro, COR.rosa, COR.verdeClaro, COR.tangerina, COR.branco];
const corDe = (lados: Lado[], l: Lado): string => CORES[lados.indexOf(l) % CORES.length];
const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

// O time somado: um número grande por linha.
function numeros(lados: Lado[]): Cartao {
  const soma = (f: (s: Stats) => number) => lados.reduce((a, l) => a + f(l.stats), 0);
  const total = soma((s) => s.total);
  const linhas = soma((s) => s.linhasAdd + s.linhasDel);
  const conhecidas = lados.every((l) => l.stats.linhasConhecidas);
  const dias = new Set(lados.flatMap((l) => Object.keys(l.stats.porDia))).size;
  const idiomas = new Set(lados.flatMap((l) => l.stats.idiomas.map((i) => i.nome))).size;
  const itens: [string, string][] = [
    [fmt(total), 'commits juntos'],
    [fmt(dias), 'dias com alguém do time codando'],
    ...(conhecidas ? [[fmt(linhas), 'linhas mexidas'] as [string, string]] : []),
    [fmt(idiomas), idiomas === 1 ? 'linguagem' : 'linguagens diferentes'],
  ];
  let corpo = t(M, 150, 'O time em números', { size: 72, peso: 800 }) + t(M, 214, `${lados.length} pessoas somadas num ano só`, { size: 34, op: 0.8 });
  itens.forEach(([n, r], i) => {
    const y = 390 + i * 210;
    corpo += t(M, y, n, { size: ajustar(n, LARG, 150, 0.6), peso: 800, cor: i === 0 ? COR.ouro : COR.branco });
    corpo += t(M, y + 58, r, { size: 38, op: 0.85 });
  });
  return moldura('time-numeros', 'O time em números', COR.pinho, COR.branco, corpo);
}

// Quem carrega o time: fatia dos commits de cada um numa barra só.
function fatias(lados: Lado[]): Cartao {
  const total = Math.max(1, lados.reduce((a, l) => a + l.stats.total, 0));
  const ordem = [...lados].sort((a, b) => b.stats.total - a.stats.total);
  let x = M;
  let barra = '';
  ordem.forEach((l) => {
    const w = Math.max(6, (l.stats.total / total) * LARG);
    barra += `<rect x="${x}" y="330" width="${w}" height="120" fill="${corDe(lados, l)}"/>`;
    x += w;
  });
  barra = `<clipPath id="tf-barra"><rect x="${M}" y="330" width="${LARG}" height="120" rx="28"/></clipPath><g clip-path="url(#tf-barra)">${barra}</g>`;
  let lista = '';
  ordem.forEach((l, i) => {
    const y = 580 + i * 128;
    const pct = Math.round((l.stats.total / total) * 100);
    lista += `<rect x="${M}" y="${y - 30}" width="28" height="28" rx="8" fill="${corDe(lados, l)}"/>`;
    lista += avatarSvg(l, M + 96, y - 16, 36, `tf-${i}`, corDe(lados, l));
    lista += t(M + 156, y, nomeDe(l.stats), { size: ajustar(nomeDe(l.stats), 470, 40, 0.56), peso: 800 });
    lista += t(L - M, y, `${pct}%`, { size: 48, peso: 800, anc: 'end', cor: i === 0 ? COR.ouro : COR.branco });
  });
  const lider = ordem[0];
  const pctLider = Math.round((lider.stats.total / total) * 100);
  const frase = pctLider >= 50 ? `${nomeDe(lider.stats)} carregou o time nas costas` : 'Trabalho dividido de verdade';
  const corpo = t(M, 150, 'Quem carrega o time', { size: 72, peso: 800 }) + t(M, 214, 'a fatia de cada um nos commits do ano', { size: 34, op: 0.8 }) + barra + lista +
    t(M, 1190, frase, { size: ajustar(frase, LARG, 52, 0.58), peso: 800, cor: COR.ouro });
  return moldura('time-fatias', 'Quem carrega o time', COR.cobalto, COR.branco, corpo);
}

// Relógio do time: em que hora cada um mais commita.
function relogio(lados: Lado[]): Cartao {
  const largura = LARG;
  const x0 = M;
  const linha = 520;
  const hx = (h: number) => x0 + (h / 24) * largura;
  let faixa = `<rect x="${x0}" y="${linha}" width="${largura}" height="16" rx="8" fill="#FFFFFF" opacity="0.18"/>`;
  [0, 6, 12, 18, 24].forEach((h) => { faixa += t(hx(h), linha + 66, `${h}h`, { size: 28, op: 0.7, anc: h === 0 ? 'start' : h === 24 ? 'end' : 'middle' }); });
  faixa += `<rect x="${hx(0)}" y="${linha}" width="${hx(6) - hx(0)}" height="16" rx="8" fill="${COR.violeta}" opacity="0.9"/>`;
  // Duas fileiras de fotos acima da faixa; se as duas estiverem ocupadas perto dali, a foto anda para o lado.
  const R = 34;
  const ocupados: { x: number; fileira: number }[] = [];
  let linhasFotos = '';
  let fotos = '';
  const livre = (x: number, f: number) => !ocupados.some((o) => o.fileira === f && Math.abs(o.x - x) < R * 2 + 16);
  [...lados].sort((a, b) => a.stats.horaCampea - b.stats.horaCampea).forEach((l, i) => {
    const alvo = hx(l.stats.horaCampea + 0.5);
    let cx = alvo;
    let fileira = livre(cx, 0) ? 0 : livre(cx, 1) ? 1 : -1;
    while (fileira < 0) {
      cx = Math.min(x0 + largura - R - 6, cx + 24);
      fileira = livre(cx, 0) ? 0 : livre(cx, 1) ? 1 : -1;
      if (cx >= x0 + largura - R - 6 && fileira < 0) { fileira = 1; break; }
    }
    cx = Math.max(x0 + R + 6, Math.min(x0 + largura - R - 6, cx));
    ocupados.push({ x: cx, fileira });
    const cy = linha - 80 - fileira * 96;
    linhasFotos += `<path d="M${cx} ${cy + R + 6} L${alvo} ${linha}" stroke="${corDe(lados, l)}" stroke-width="4" fill="none"/>`;
    fotos += avatarSvg(l, cx, cy, R, `tr-${i}`, corDe(lados, l));
  });
  faixa += linhasFotos + fotos; // linhas antes, para nenhuma passar por cima de uma foto
  let lista = '';
  [...lados].sort((a, b) => a.stats.horaCampea - b.stats.horaCampea).forEach((l, i) => {
    const y = 700 + i * 92;
    const h = l.stats.horaCampea;
    const turno = h < 6 ? 'de madrugada' : h < 12 ? 'de manhã' : h < 18 ? 'à tarde' : 'à noite';
    lista += t(M, y, nomeDe(l.stats), { size: ajustar(nomeDe(l.stats), 520, 40, 0.56), peso: 800, cor: corDe(lados, l) });
    lista += t(L - M, y, `${String(h).padStart(2, '0')}h, ${turno}`, { size: 38, anc: 'end' });
  });
  const corujas = lados.filter((l) => l.stats.horaCampea < 6).length;
  const frase = corujas ? `${corujas === 1 ? 'Uma coruja' : `${corujas} corujas`} no time` : 'Ninguém aqui vira a noite. Ainda.';
  const corpo = t(M, 150, 'O relógio do time', { size: 72, peso: 800 }) + t(M, 214, 'a hora em que cada um mais commita', { size: 34, op: 0.8 }) + faixa + lista +
    t(M, 1190, frase, { size: ajustar(frase, LARG, 52, 0.58), peso: 800, cor: COR.ouro });
  return moldura('time-relogio', 'O relógio do time', COR.tinta, COR.branco, corpo);
}

// O ano do time mês a mês, com a cor de cada pessoa empilhada.
function meses(lados: Lado[]): Cartao {
  const somaMes = MESES.map((_, m) => lados.reduce((a, l) => a + (l.stats.meses[m] || 0), 0));
  const maior = Math.max(1, ...somaMes);
  const larguraBarra = LARG / 12 - 14;
  const base = 1000;
  const alturaMax = 560;
  let barras = '';
  MESES.forEach((rotulo, m) => {
    const x = M + m * (LARG / 12) + 7;
    let y = base;
    lados.forEach((l) => {
      const v = l.stats.meses[m] || 0;
      if (!v) return;
      const h = (v / maior) * alturaMax;
      barras += `<rect x="${x}" y="${y - h}" width="${larguraBarra}" height="${h}" fill="${corDe(lados, l)}"/>`;
      y -= h;
    });
    barras += t(x + larguraBarra / 2, base + 46, rotulo, { size: 26, anc: 'middle', op: somaMes[m] === maior ? 1 : 0.7, peso: somaMes[m] === maior ? 800 : 500 });
  });
  let legenda = '';
  lados.forEach((l, i) => {
    const x = M + (i % 3) * (LARG / 3);
    const y = 330 + Math.floor(i / 3) * 52;
    legenda += `<rect x="${x}" y="${y - 24}" width="24" height="24" rx="6" fill="${corDe(lados, l)}"/>` + t(x + 36, y - 2, nomeDe(l.stats), { size: ajustar(nomeDe(l.stats), LARG / 3 - 50, 28, 0.56), peso: 700 });
  });
  const campeao = somaMes.indexOf(maior);
  const nomes = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
  const frase = `${nomes[campeao]} foi o mês mais quente: ${fmt(maior)} commits`;
  const corpo = t(M, 150, 'O ano do time', { size: 72, peso: 800 }) + t(M, 214, 'commits por mês, cada cor é uma pessoa', { size: 34, op: 0.8 }) + legenda + barras +
    t(M, 1190, frase, { size: ajustar(frase, LARG, 48, 0.58), peso: 800, cor: COR.ouro });
  return moldura('time-meses', 'O ano do time', '#23205E', COR.branco, corpo);
}

// Linguagens do time: as mais usadas somando todo mundo, e quem manda em cada uma.
function linguagens(lados: Lado[]): Cartao | null {
  const soma = new Map<string, number>();
  lados.forEach((l) => l.stats.idiomas.forEach((i) => soma.set(i.nome, (soma.get(i.nome) || 0) + i.linhas)));
  const top = [...soma.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
  if (!top.length) return null;
  const total = Math.max(1, [...soma.values()].reduce((a, b) => a + b, 0));
  let linhas = '';
  top.forEach(([nome, n], i) => {
    const y = 360 + i * 160;
    const dono = lados.reduce((a, b) => ((b.stats.idiomas.find((x) => x.nome === nome)?.linhas || 0) > (a.stats.idiomas.find((x) => x.nome === nome)?.linhas || 0) ? b : a));
    const pct = Math.round((n / total) * 100);
    linhas += t(M, y, nome, { size: ajustar(nome, 520, 52, 0.58), peso: 800 });
    linhas += t(L - M, y, `${pct}%`, { size: 48, peso: 800, anc: 'end', cor: i === 0 ? COR.ouro : COR.branco });
    linhas += `<rect x="${M}" y="${y + 24}" width="${LARG}" height="14" rx="7" fill="#FFFFFF" opacity="0.15"/>`;
    linhas += `<rect x="${M}" y="${y + 24}" width="${Math.max(14, (n / top[0][1]) * LARG)}" height="14" rx="7" fill="${i === 0 ? COR.ouro : COR.branco}"/>`;
    linhas += t(M, y + 80, `quem manda: ${nomeDe(dono.stats)}`, { size: 30, op: 0.8 });
  });
  const corpo = t(M, 150, 'As linguagens do time', { size: ajustar('As linguagens do time', LARG, 72, 0.58), peso: 800 }) + t(M, 214, 'somando as linhas de todo mundo', { size: 34, op: 0.8 }) + linhas;
  return moldura('time-linguagens', 'As linguagens do time', COR.violeta, COR.branco, corpo);
}

// Cada um no seu papel: um título por pessoa, sem repetir.
interface Papel { titulo: string; frase: (s: Stats) => string; nota: (s: Stats) => number }
const PAPEIS: Papel[] = [
  { titulo: 'A coruja', frase: (s) => `${Math.round(s.madrugadaPct * 100)}% dos commits de madrugada`, nota: (s) => s.madrugadaPct },
  { titulo: 'O maratonista', frase: (s) => `${s.sequencia.dias} dias seguidos sem parar`, nota: (s) => s.sequencia.dias / 60 },
  { titulo: 'A metralhadora', frase: (s) => (s.diaInsano ? `${s.diaInsano.commits} commits num dia só` : 'rajadas de commits'), nota: (s) => (s.diaInsano?.commits || 0) / 40 },
  { titulo: 'O constante', frase: (s) => `presente em ${s.dias} dias do ano`, nota: (s) => s.dias / 250 },
  { titulo: 'O madrugador', frase: (s) => `${Math.round(s.manhaCedoPct * 100)}% antes das 9h`, nota: (s) => s.manhaCedoPct * 1.5 },
  { titulo: 'O do fim de semana', frase: (s) => `${Math.round(s.fimDeSemanaPct * 100)}% no sábado e domingo`, nota: (s) => s.fimDeSemanaPct * 1.4 },
  { titulo: 'O sem medo da sexta', frase: (s) => `${s.sextou} commits na sexta à tarde`, nota: (s) => s.sextou / 60 },
];

function papeis(lados: Lado[]): Cartao {
  // Distribui do par (pessoa, papel) com nota mais alta para o mais baixo, sem repetir nenhum dos dois.
  const pares = lados.flatMap((l) => PAPEIS.map((p) => ({ l, p, nota: p.nota(l.stats) }))).sort((a, b) => b.nota - a.nota);
  const dono = new Map<Lado, Papel>();
  const usados = new Set<Papel>();
  for (const par of pares) {
    if (dono.has(par.l) || usados.has(par.p)) continue;
    dono.set(par.l, par.p);
    usados.add(par.p);
  }
  let linhas = '';
  lados.forEach((l, i) => {
    const papel = dono.get(l)!;
    const y = 330 + i * 168;
    linhas += avatarSvg(l, M + 56, y, 50, `tpp-${i}`, corDe(lados, l));
    linhas += t(M + 140, y - 12, papel.titulo, { size: 44, peso: 800, cor: COR.tinta });
    linhas += t(M + 140, y + 34, `${nomeDe(l.stats)}: ${papel.frase(l.stats)}`, { size: ajustar(`${nomeDe(l.stats)}: ${papel.frase(l.stats)}`, LARG - 150, 30, 0.54), cor: COR.tinta, op: 0.8 });
  });
  const corpo = t(M, 150, 'Cada um no seu papel', { size: 72, peso: 800, cor: COR.tinta }) + t(M, 214, 'o jeito de codar de cada pessoa do time', { size: 34, cor: COR.tinta, op: 0.8 }) + linhas;
  return moldura('time-papeis', 'Cada um no seu papel', COR.ouro, COR.tinta, corpo);
}

export function renderTime(lados: Lado[]): Cartao[] {
  if (lados.length < 2) return [];
  const ordem = ordenarTime(lados);
  const extras = [numeros(lados), fatias(lados), relogio(lados), meses(lados), linguagens(lados), papeis(lados)].filter((c): c is Cartao => Boolean(c));
  return [capa(lados), ...extras, categorias(lados), podio(ordem), tabela(ordem)];
}
