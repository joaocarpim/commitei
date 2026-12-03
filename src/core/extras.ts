import { COR, L, LARG, M, ajustar, bloco, fmt, moldura, quebrar, t } from './render';
import { renderCartoes } from './render';
import { conquistas, TOTAL_CONQUISTAS } from './conquistas';
import { nivel, TOTAL_NIVEIS } from './nivel';
import { signo } from './signo';
import type { Cartao, Comunidade, OpcoesCartao, Stats } from './tipos';

// Cartões de conquistas, signo, comunidade e classificação.

function medalha(cx: number, cy: number, r: number, cor: string, ganhou: boolean): string {
  if (!ganhou) {
    return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#FFFFFF" opacity="0.08"/>` +
      `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="4" stroke-dasharray="10 8"/>` +
      `<rect x="${cx - 16}" y="${cy - 4}" width="32" height="26" rx="6" fill="#FFFFFF" opacity="0.35"/>` +
      `<path d="M${cx - 10} ${cy - 4} v-8 a10 10 0 0 1 20 0 v8" fill="none" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="5"/>`;
  }
  const estrela = Array.from({ length: 10 }, (_, k) => {
    const a = (-90 + k * 36) * Math.PI / 180;
    const rr = k % 2 ? r * 0.26 : r * 0.55;
    return `${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${cor}"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r - 9}" fill="none" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="4"/>` +
    `<polygon points="${estrela}" fill="#FFFFFF"/>`;
}

export function cartaoConquistas(s: Stats): Cartao {
  const lista = conquistas(s);
  const ganhas = lista.filter((c) => c.ganhou).length;
  const col = 4;
  const cel = LARG / col;
  let grade = '';
  lista.forEach((c, i) => {
    const cx = M + cel * (i % col) + cel / 2;
    const cy = 330 + Math.floor(i / col) * 212;
    grade += medalha(cx, cy, 56, c.cor, c.ganhou);
    const linhas = quebrar(c.nome, 24, cel - 16, 0.55).slice(0, 2);
    grade += linhas.map((l, k) => t(cx, cy + 92 + k * 27, l, { size: 24, anc: 'middle', peso: c.ganhou ? 800 : 500, op: c.ganhou ? 1 : 0.45 })).join('');
  });
  const corpo =
    t(M, 150, 'Conquistas destravadas', { size: 60, peso: 800 }) +
    t(M, 212, `${ganhas} de ${TOTAL_CONQUISTAS}${ganhas === TOTAL_CONQUISTAS ? '. Zerou o jogo.' : ''}`, { size: 40, cor: COR.ouro }) +
    grade;
  return moldura('conquistas', 'Conquistas', COR.tinta, COR.branco, corpo);
}

export function cartaoSigno(s: Stats): Cartao {
  const g = signo(s);
  const cx = L / 2;
  const cy = 520;
  let ceu = '';
  for (let k = 0; k < 40; k++) {
    const x = (k * 263) % L;
    const y = 80 + ((k * 151) % 1100);
    ceu += `<circle cx="${x}" cy="${y}" r="${1.5 + (k % 3)}" fill="#FFFFFF" opacity="${0.25 + (k % 4) * 0.12}"/>`;
  }
  let roda = `<circle cx="${cx}" cy="${cy}" r="230" fill="none" stroke="${COR.ouro}" stroke-opacity="0.6" stroke-width="3"/>` +
    `<circle cx="${cx}" cy="${cy}" r="180" fill="none" stroke="${COR.ouro}" stroke-opacity="0.3" stroke-width="2"/>`;
  for (let k = 0; k < 12; k++) {
    const a = (k * 30 - 90) * Math.PI / 180;
    roda += `<line x1="${(cx + 180 * Math.cos(a)).toFixed(1)}" y1="${(cy + 180 * Math.sin(a)).toFixed(1)}" x2="${(cx + 230 * Math.cos(a)).toFixed(1)}" y2="${(cy + 230 * Math.sin(a)).toFixed(1)}" stroke="${COR.ouro}" stroke-opacity="0.6" stroke-width="3"/>`;
  }
  const hora = (s.horaCampea + 0.5) / 24 * Math.PI * 2 - Math.PI / 2;
  roda += `<circle cx="${(cx + 205 * Math.cos(hora)).toFixed(1)}" cy="${(cy + 205 * Math.sin(hora)).toFixed(1)}" r="18" fill="${COR.ouro}"/>`;
  const maiorPalavra = g.signo.split(/\s+/).reduce((a, b) => (b.length > a.length ? b : a), '');
  const tam = ajustar(maiorPalavra, 320, 64, 0.62);
  const nomeSigno = quebrar(g.signo, tam, 330, 0.62).slice(0, 2);
  const previsao = quebrar(g.previsao, 38, LARG - 64).slice(0, 3);
  const corpo = ceu +
    t(M, 150, 'Seu signo dev', { size: 60, peso: 800 }) +
    roda +
    bloco(nomeSigno, cx, cy + 10 - (nomeSigno.length - 1) * tam * 0.55, tam * 1.05, { size: tam, peso: 800, cor: COR.ouro, anc: 'middle' }) +
    t(cx, cy + 90, `pelo seu horário: ${String(s.horaCampea).padStart(2, '0')}h`, { size: 26, anc: 'middle', op: 0.75 }) +
    t(M, 840, `Ascendente em ${g.ascendente}`, { size: ajustar(`Ascendente em ${g.ascendente}`, LARG, 46, 0.56), peso: 800 }) +
    t(M, 900, g.lua, { size: 40, op: 0.85 }) +
    `<rect x="${M}" y="950" width="${LARG}" height="${70 + previsao.length * 46}" rx="26" fill="#FFFFFF" opacity="0.1"/>` +
    t(M + 32, 1000, `Previsão para ${s.ano + 1}`, { size: 28, cor: COR.ouro, peso: 800 }) +
    bloco(previsao, M + 32, 1046, 46, { size: 38 });
  return moldura('signo', 'Signo dev', '#1B1446', COR.branco, corpo);
}

export function cartaoComunidade(s: Stats, c: Comunidade): Cartao {
  const linhas: [string, number][] = [
    ['Commits', c.total], ['Dias ativos', c.dias], ['Maior sequência', c.sequencia], ['Madrugada', c.madrugada],
  ];
  const melhor = linhas.reduce((a, b) => (b[1] > a[1] ? b : a));
  let barras = '';
  linhas.forEach(([rotulo, pct], i) => {
    const y = 470 + i * 150;
    barras += t(M, y, rotulo, { size: 40, peso: 800, cor: COR.tinta });
    barras += t(L - M, y, `${Math.round(pct)}%`, { size: 56, peso: 800, cor: COR.tinta, anc: 'end' });
    barras += `<rect x="${M}" y="${y + 24}" width="${LARG}" height="30" rx="15" fill="${COR.tinta}" opacity="0.15"/>`;
    barras += `<rect x="${M}" y="${y + 24}" width="${Math.max(30, (pct / 100) * LARG)}" height="30" rx="15" fill="${pct === melhor[1] ? COR.cobalto : COR.tinta}"/>`;
  });
  const destaque = `Top ${Math.max(1, 100 - Math.round(melhor[1]))}% em ${melhor[0].toLowerCase()}`;
  const corpo =
    t(M, 150, 'Você no meio da galera', { size: 60, peso: 800, cor: COR.tinta }) +
    t(M, 212, `entre ${fmt(c.amostra)} perfis que já passaram pelo commitei`, { size: 34, cor: COR.tinta, op: 0.75 }) +
    t(M, 340, destaque, { size: ajustar(destaque, LARG, 84, 0.6), peso: 800, cor: COR.cobalto }) +
    barras +
    t(M, 1110, 'Cada barra mostra quanto da comunidade ficou atrás de você.', { size: 32, cor: COR.tinta, op: 0.7 });
  return moldura('comunidade', 'Comunidade', COR.verdeClaro, COR.tinta, corpo);
}

export function cartaoNivel(s: Stats): Cartao {
  const n = nivel(s);
  const nomes = ['Estagiário do Commit', 'Júnior Destemido', 'Pleno Confiante', 'Sênior Sábio', 'Tech Lead Lendário', 'Lenda do Git', 'Mito do Merge'];
  // Escada de níveis, de baixo para cima.
  let escada = '';
  nomes.forEach((nome, i) => {
    const y = 1040 - i * 62;
    const atual = i + 1 === n.nivel;
    const passou = i + 1 < n.nivel;
    escada += `<rect x="${L - M - 340 + i * 22}" y="${y - 40}" width="${340 - i * 22}" height="52" rx="14" fill="${atual ? COR.ouro : '#FFFFFF'}" opacity="${atual ? 1 : passou ? 0.3 : 0.1}"/>`;
    escada += t(L - M - 324 + i * 22, y - 6, nome, { size: ajustar(nome, 300 - i * 22, 26, 0.56), peso: atual ? 800 : 500, cor: atual ? COR.tinta : COR.branco, op: atual || passou ? 1 : 0.5 });
  });
  const tam = ajustar(n.titulo, 470, 84, 0.6);
  const titulo = quebrar(n.titulo, tam, 470, 0.6).slice(0, 3);
  const falta = n.teto ? `faltam ${fmt(n.teto - n.xp)} XP para ${n.proximo}` : 'Nível máximo. Não tem mais escada.';
  const corpo =
    t(M, 150, 'Sua classificação', { size: 60, peso: 800 }) +
    t(M, 212, `nível ${n.nivel} de ${TOTAL_NIVEIS}`, { size: 40, cor: COR.ouro }) +
    bloco(titulo, M, 330, tam * 1.02, { size: tam, peso: 800, cor: COR.ouro }) +
    t(M, 330 + titulo.length * tam * 1.02 + 30, `${fmt(n.xp)} XP`, { size: 64, peso: 800 }) +
    `<rect x="${M}" y="${330 + titulo.length * tam * 1.02 + 60}" width="470" height="26" rx="13" fill="#FFFFFF" opacity="0.15"/>` +
    `<rect x="${M}" y="${330 + titulo.length * tam * 1.02 + 60}" width="${Math.max(26, 470 * n.progresso)}" height="26" rx="13" fill="${COR.ouro}"/>` +
    bloco(quebrar(falta, 30, 470, 0.55), M, 330 + titulo.length * tam * 1.02 + 130, 38, { size: 30, op: 0.85 }) +
    bloco(quebrar(n.frase, 34, 470, 0.55).slice(0, 4), M, 880, 44, { size: 34, peso: 800 }) +
    escada;
  return moldura('nivel', 'Classificação', COR.cobalto, COR.branco, corpo);
}

export function cartoesDoPerfil(s: Stats, opcoes: Partial<OpcoesCartao> & { comunidade?: Comunidade | null } = {}): Cartao[] {
  const base = renderCartoes(s, opcoes);
  if (!base.length) return base;
  const persona = base.findIndex((c) => c.id === 'persona');
  const extras = [cartaoSigno(s), cartaoConquistas(s)];
  if (opcoes.comunidade && opcoes.comunidade.amostra >= 20) extras.push(cartaoComunidade(s, opcoes.comunidade));
  base.splice(persona, 0, ...extras);
  base.push(cartaoNivel(s));
  return base;
}

