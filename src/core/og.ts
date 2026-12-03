import { COR, ajustar, esc, fmt, t } from './render';
import { avatarSvg, coroa, placar } from './versus';
import { nivel, xpDe } from './nivel';
import type { Stats } from './tipos';

// Imagens de prévia (1200×630) e o selo do README. Só SVG: o servidor transforma em PNG.

const W = 1200;
const H = 630;
const FONTE = "'Bricolage Grotesque','Segoe UI','Helvetica Neue',Arial,sans-serif";
const nomeDe = (s: Stats): string => (s.usuario ? `@${s.usuario}` : s.nome || 'Você');

function base(fundo: string, corpo: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${FONTE}"><rect width="${W}" height="${H}" fill="${fundo}"/>${corpo}` +
    t(60, 590, 'commitei', { size: 34, peso: 800 }) + t(W - 60, 590, 'o Wrapped do seu ano de código', { size: 26, anc: 'end', op: 0.75 }) + '</svg>';
}

export interface FotoOg { stats: Stats; avatar: string | null }

export function ogPerfil(p: FotoOg): string {
  const s = p.stats;
  const n = nivel(s);
  const numeros: [string, string][] = [[fmt(s.total), 'commits'], [fmt(s.dias), 'dias ativos'], [`${s.sequencia.dias}`, 'dias seguidos'], [`${String(s.horaCampea).padStart(2, '0')}h`, 'hora favorita']];
  let blocos = '';
  numeros.forEach(([v, r], i) => {
    const x = 420 + (i % 2) * 360;
    const y = 300 + Math.floor(i / 2) * 120;
    blocos += t(x, y, v, { size: 72, peso: 800, cor: i === 0 ? COR.ouro : COR.branco }) + t(x, y + 36, r, { size: 26, op: 0.8 });
  });
  const titulo = `${nomeDe(s)} em ${s.ano}`;
  const corpo =
    avatarSvg(p, 200, 280, 140, 'og-a', COR.ouro) +
    t(420, 130, titulo, { size: ajustar(titulo, 720, 64, 0.56), peso: 800 }) +
    t(420, 190, `${s.persona.titulo}, ${n.titulo}`, { size: ajustar(`${s.persona.titulo}, ${n.titulo}`, 720, 36, 0.56), cor: COR.ouro, peso: 800 }) +
    blocos +
    t(200, 480, `${fmt(n.xp)} XP`, { size: 34, peso: 800, anc: 'middle' });
  return base(COR.cobalto, corpo);
}

export function ogVersus(a: FotoOg, b: FotoOg): string {
  const p = placar(a.stats, b.stats);
  const vencedor = p.vencedor === 'a' ? a : p.vencedor === 'b' ? b : null;
  const corpo =
    `<path d="M0 0 L${W * 0.58} 0 L${W * 0.42} ${H} L0 ${H} Z" fill="${COR.cobalto}"/><path d="M${W * 0.58} 0 L${W} 0 L${W} ${H} L${W * 0.42} ${H} Z" fill="${COR.rosa}"/>` +
    avatarSvg(a, 230, 270, 130, 'og-va', p.vencedor === 'a' ? COR.ouro : COR.branco) +
    avatarSvg(b, W - 230, 270, 130, 'og-vb', p.vencedor === 'b' ? COR.ouro : COR.branco) +
    (p.vencedor === 'a' ? coroa(230, 60, 110) : '') + (p.vencedor === 'b' ? coroa(W - 230, 60, 110) : '') +
    t(230, 460, nomeDe(a.stats), { size: ajustar(nomeDe(a.stats), 380, 40, 0.56), peso: 800, anc: 'middle' }) +
    t(W - 230, 460, nomeDe(b.stats), { size: ajustar(nomeDe(b.stats), 380, 40, 0.56), peso: 800, anc: 'middle' }) +
    t(W / 2, 250, 'VS', { size: 120, peso: 800, cor: COR.ouro, anc: 'middle' }) +
    t(W / 2, 350, `${p.pontosA} × ${p.pontosB}`, { size: 64, peso: 800, anc: 'middle' }) +
    t(W / 2, 520, vencedor ? `${nomeDe(vencedor.stats)} levou ${a.stats.ano}` : 'Empate técnico', { size: 40, peso: 800, anc: 'middle' });
  return base(COR.violeta, corpo);
}

export function ogTime(membros: FotoOg[]): string {
  const ordem = [...membros].sort((x, y) => xpDe(y.stats) - xpDe(x.stats));
  const passo = 1080 / ordem.length;
  let fotos = '';
  ordem.forEach((m, i) => {
    const cx = 60 + passo * i + passo / 2;
    const r = i === 0 ? 100 : 72;
    fotos += avatarSvg(m, cx, 300, r, `og-t${i}`, i === 0 ? COR.ouro : COR.branco);
    if (i === 0) fotos += coroa(cx, 300 - r - 90, 100);
    fotos += t(cx, 300 + r + 50, `${i + 1}º ${nomeDe(m.stats)}`, { size: ajustar(`${i + 1}º ${nomeDe(m.stats)}`, passo - 10, 30, 0.56), peso: 800, anc: 'middle' });
  });
  const corpo = t(60, 100, `O ranking do time em ${ordem[0]?.stats.ano ?? ''}`, { size: 56, peso: 800 }) + fotos;
  return base(COR.violeta, corpo);
}

// Selo para o README do GitHub (495×195). Fonte do sistema para não pesar.
export function selo(s: Stats, tema: 'escuro' | 'claro' = 'escuro'): string {
  const n = nivel(s);
  const fundo = tema === 'claro' ? '#FFFFFF' : '#0E0E24';
  const texto = tema === 'claro' ? '#15152B' : '#EEF1F6';
  const mudo = tema === 'claro' ? '#5B6078' : '#A6ABCC';
  const fonte = "'Segoe UI',Ubuntu,'Helvetica Neue',Arial,sans-serif";
  const linha = (x: number, y: number, v: string, r: string): string =>
    `<text x="${x}" y="${y}" font-size="26" font-weight="800" fill="${texto}">${esc(v)}</text><text x="${x}" y="${y + 20}" font-size="12" fill="${mudo}">${esc(r)}</text>`;
  const pct = Math.round(n.progresso * 100);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="495" height="195" viewBox="0 0 495 195" font-family="${fonte}" role="img" aria-label="${esc(`${nomeDe(s)} em ${s.ano}: ${s.total} commits, ${n.titulo}`)}">` +
    `<rect x="0.5" y="0.5" width="494" height="194" rx="14" fill="${fundo}" stroke="${tema === 'claro' ? '#E2E5EE' : '#2E2E62'}"/>` +
    `<path d="M24 40V26m10 14V20m10 20V30" stroke="#FFC529" stroke-width="4" stroke-linecap="round"/>` +
    `<text x="58" y="38" font-size="16" font-weight="800" fill="${texto}">${esc(`${nomeDe(s)} em ${s.ano}`)}</text>` +
    `<text x="471" y="38" font-size="12" fill="${mudo}" text-anchor="end">commitei</text>` +
    `<text x="24" y="78" font-size="20" font-weight="800" fill="#FFC529">${esc(n.titulo)}</text>` +
    `<text x="471" y="78" font-size="13" fill="${mudo}" text-anchor="end">${esc(s.persona.titulo)}</text>` +
    `<rect x="24" y="90" width="447" height="8" rx="4" fill="${tema === 'claro' ? '#EEF1F6' : '#212150'}"/><rect x="24" y="90" width="${Math.max(8, 4.47 * pct)}" height="8" rx="4" fill="#FFC529"/>` +
    linha(24, 138, fmt(s.total), 'commits') + linha(140, 138, fmt(s.dias), 'dias ativos') + linha(256, 138, `${s.sequencia.dias}`, 'dias seguidos') + linha(380, 138, `${fmt(n.xp)}`, 'XP') +
    `<text x="24" y="182" font-size="11" fill="${mudo}">nível ${n.nivel} de 7</text></svg>`;
}
