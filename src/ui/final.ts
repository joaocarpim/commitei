import type { Composicao } from '../core/musica';
import type { Stats } from '../core/tipos';
import { placar } from '../core/versus';

// Cena final, no estilo da retrospectiva do Spotify, desenhada em canvas 1080×1350.
// O mesmo desenho aparece no fim da história e no vídeo.

export interface Cena {
  duracao: number;
  desenhar(g: CanvasRenderingContext2D, t: number): void;
}

export const LARGURA = 1080;
export const ALTURA = 1350;
const FONTE = "'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif";
const C = { noite: '#0E0E24', tinta: '#15152B', cobalto: '#2336F0', rosa: '#FF3E8E', ouro: '#FFC529', verde: '#5BE49B', violeta: '#6D3BF2', branco: '#FFFFFF', gelo: '#EEF1F6' };

const limitar = (v: number, a = 0, b = 1): number => Math.max(a, Math.min(b, v));
const fase = (t: number, ini: number, dur: number): number => limitar((t - ini) / dur);
const saida = (p: number): number => 1 - Math.pow(1 - p, 3);
const elastico = (p: number): number => {
  const c = 1.70158 * 1.4;
  return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2);
};
const nomeDe = (s: Stats): string => (s.usuario ? `@${s.usuario}` : s.nome || 'Você');
const fmt = (n: number): string => Math.round(n).toLocaleString('pt-BR');

function gerador(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

interface Confete { x: number; atraso: number; vel: number; giro: number; cor: string; larg: number; balanco: number }

function criarConfetes(semente: number, n = 140): Confete[] {
  const r = gerador(semente);
  const cores = [C.ouro, C.rosa, C.verde, C.cobalto, C.branco, C.violeta];
  return Array.from({ length: n }, () => ({
    x: r() * LARGURA, atraso: r() * 2600, vel: 0.35 + r() * 0.45, giro: (r() - 0.5) * 0.02,
    cor: cores[Math.floor(r() * cores.length)], larg: 12 + r() * 16, balanco: r() * Math.PI * 2,
  }));
}

function confetes(g: CanvasRenderingContext2D, lista: Confete[], t: number): void {
  if (t <= 0) return;
  for (const c of lista) {
    const vida = t - c.atraso;
    if (vida < 0) continue;
    const ciclo = (vida * c.vel) % (ALTURA + 200);
    const y = ciclo - 100;
    const x = c.x + Math.sin(vida * 0.003 + c.balanco) * 40;
    g.save();
    g.translate(x, y);
    g.rotate(vida * c.giro);
    g.fillStyle = c.cor;
    g.fillRect(-c.larg / 2, -c.larg / 4, c.larg, c.larg / 2);
    g.restore();
  }
}

function texto(g: CanvasRenderingContext2D, s: string, x: number, y: number, tamanho: number, opcoes: { peso?: number; cor?: string; alinhar?: CanvasTextAlign; maxLarg?: number; alfa?: number } = {}): void {
  const { peso = 800, cor = C.branco, alinhar = 'left', maxLarg = LARGURA - 160, alfa = 1 } = opcoes;
  g.save();
  g.globalAlpha *= alfa;
  let tam = tamanho;
  g.font = `${peso} ${tam}px ${FONTE}`;
  while (g.measureText(s).width > maxLarg && tam > 16) {
    tam -= 2;
    g.font = `${peso} ${tam}px ${FONTE}`;
  }
  g.fillStyle = cor;
  g.textAlign = alinhar;
  g.textBaseline = 'alphabetic';
  g.fillText(s, x, y);
  g.restore();
}

function foto(g: CanvasRenderingContext2D, img: HTMLImageElement | null, s: Stats, cx: number, cy: number, r: number, anel: string): void {
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.closePath();
  g.save();
  g.clip();
  if (img && img.complete && img.naturalWidth) g.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  else {
    g.fillStyle = C.tinta;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    texto(g, (s.usuario || s.nome || '?').slice(0, 2).toUpperCase(), cx, cy + r * 0.3, r * 0.9, { alinhar: 'center' });
  }
  g.restore();
  g.lineWidth = 12;
  g.strokeStyle = anel;
  g.beginPath();
  g.arc(cx, cy, r + 6, 0, Math.PI * 2);
  g.stroke();
  g.restore();
}

function desenharCoroa(g: CanvasRenderingContext2D, cx: number, y: number, larg: number): void {
  const h = larg * 0.62;
  const x = cx - larg / 2;
  g.save();
  g.beginPath();
  g.moveTo(x, y + h);
  g.lineTo(x, y + h * 0.25);
  g.lineTo(x + larg * 0.27, y + h * 0.58);
  g.lineTo(cx, y);
  g.lineTo(x + larg * 0.73, y + h * 0.58);
  g.lineTo(x + larg, y + h * 0.25);
  g.lineTo(x + larg, y + h);
  g.closePath();
  g.fillStyle = C.ouro;
  g.fill();
  g.lineWidth = 6;
  g.lineJoin = 'round';
  g.strokeStyle = C.tinta;
  g.stroke();
  g.restore();
}

// Bolinhas de commit subindo no fundo.
function fundoDeCommits(g: CanvasRenderingContext2D, t: number, semente: number, cor: string): void {
  const r = gerador(semente);
  g.save();
  for (let i = 0; i < 36; i++) {
    const x = r() * LARGURA;
    const vel = 0.03 + r() * 0.05;
    const tam = 6 + r() * 14;
    const y = ALTURA + 40 - ((t * vel + r() * ALTURA) % (ALTURA + 80));
    g.globalAlpha = 0.12 + r() * 0.18;
    g.fillStyle = cor;
    g.beginPath();
    g.arc(x, y, tam, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

function rodape(g: CanvasRenderingContext2D, cor: string): void {
  texto(g, 'commitei', 84, 1272, 42, { cor });
  texto(g, 'joaocarpim.github.io/commitei', 996, 1272, 30, { peso: 500, cor, alinhar: 'right', alfa: 0.75 });
}

export function cenaPerfil(s: Stats, img: HTMLImageElement | null, trilha: Composicao): Cena {
  const confeteLista = criarConfetes(s.total * 7 + 3);
  const numeros: [number, string][] = [
    [s.total, 'commits'], [s.dias, 'dias ativos'], [s.sequencia.dias, 'dias seguidos'], [s.horaCampea, 'hora favorita'],
  ];
  return {
    duracao: 6800,
    desenhar(g, t) {
      g.fillStyle = C.noite;
      g.fillRect(0, 0, LARGURA, ALTURA);
      // Círculo que abre a cena
      const abre = saida(fase(t, 0, 800));
      g.fillStyle = C.cobalto;
      g.beginPath();
      g.arc(LARGURA / 2, 380, abre * 1700, 0, Math.PI * 2);
      g.fill();
      fundoDeCommits(g, t, 11, C.branco);
      confetes(g, confeteLista, t - 3000);

      texto(g, `Seu ${s.ano} em resumo`, LARGURA / 2, 120 + (1 - saida(fase(t, 700, 500))) * 30, 46, { peso: 500, alinhar: 'center', alfa: fase(t, 700, 500) });

      // Foto com anel girando
      const pf = fase(t, 350, 850);
      if (pf > 0) {
        const esc = elastico(pf);
        g.save();
        g.translate(LARGURA / 2, 380);
        g.scale(esc, esc);
        g.save();
        g.rotate(t * 0.0012);
        g.setLineDash([26, 18]);
        g.lineWidth = 8;
        g.strokeStyle = C.ouro;
        g.beginPath();
        g.arc(0, 0, 205, 0, Math.PI * 2);
        g.stroke();
        g.restore();
        foto(g, img, s, 0, 0, 165, C.branco);
        g.restore();
      }
      texto(g, nomeDe(s), LARGURA / 2, 640 + (1 - saida(fase(t, 1000, 500))) * 30, 64, { alinhar: 'center', alfa: fase(t, 1000, 500) });

      // Números contando
      numeros.forEach(([n, rotulo], i) => {
        const ini = 1500 + i * 260;
        const p = fase(t, ini, 420);
        if (p <= 0) return;
        const col = i % 2;
        const lin = Math.floor(i / 2);
        const x = 84 + col * 468;
        const y = 700 + lin * 196;
        g.save();
        g.translate(x + 222, y + 85);
        const e = elastico(p);
        g.scale(e, e);
        g.globalAlpha = p;
        g.fillStyle = 'rgba(255,255,255,0.14)';
        g.beginPath();
        g.roundRect(-222, -85, 444, 170, 30);
        g.fill();
        g.restore();
        const contagem = n * saida(fase(t, ini, 1000));
        const valor = rotulo === 'hora favorita' ? `${String(Math.round(contagem)).padStart(2, '0')}h` : fmt(contagem);
        texto(g, valor, x + 34, y + 100, 82, { alfa: p, cor: i === 0 ? C.ouro : C.branco, maxLarg: 390 });
        texto(g, rotulo, x + 34, y + 146, 32, { peso: 500, alfa: p * 0.85 });
      });

      // Perfil entra batendo
      const pp = fase(t, 2900, 450);
      if (pp > 0) {
        g.save();
        g.translate(LARGURA / 2, 1150);
        const esc = 1 + (1 - saida(pp)) * 1.2;
        g.scale(esc, esc);
        texto(g, s.persona.titulo, 0, 0, 104, { alinhar: 'center', cor: C.ouro, alfa: pp });
        g.restore();
      }
      texto(g, `trilha: ${trilha.nome}`, LARGURA / 2, 1212, 32, { peso: 500, alinhar: 'center', alfa: fase(t, 3500, 600) * 0.85 });
      rodape(g, C.branco);
    },
  };
}

export function cenaVersus(a: Stats, b: Stats, imgA: HTMLImageElement | null, imgB: HTMLImageElement | null): Cena {
  const p = placar(a, b);
  const confeteLista = criarConfetes(a.total * 13 + b.total);
  const passo = 430;
  const inicioLinhas = 1700;
  const fimLinhas = inicioLinhas + p.categorias.length * passo;
  const coroaEm = fimLinhas + 300;
  return {
    duracao: coroaEm + 2600,
    desenhar(g, t) {
      // Tremida quando o VS bate
      const tremor = t > 1150 && t < 1450 ? (1 - fase(t, 1150, 300)) * 14 : 0;
      g.save();
      g.translate((Math.sin(t * 0.13) * tremor) | 0, (Math.cos(t * 0.17) * tremor) | 0);
      g.fillStyle = C.noite;
      g.fillRect(-20, -20, LARGURA + 40, ALTURA + 40);
      const w = saida(fase(t, 0, 650));
      g.fillStyle = C.cobalto;
      g.beginPath(); g.moveTo(-20, -20); g.lineTo(LARGURA * 0.62 * w, -20); g.lineTo(LARGURA * 0.38 * w, ALTURA + 20); g.lineTo(-20, ALTURA + 20); g.fill();
      g.fillStyle = C.rosa;
      g.beginPath(); g.moveTo(LARGURA + 20, -20); g.lineTo(LARGURA - LARGURA * 0.38 * w, -20); g.lineTo(LARGURA - LARGURA * 0.62 * w, ALTURA + 20); g.lineTo(LARGURA + 20, ALTURA + 20); g.fill();
      fundoDeCommits(g, t, 5, C.branco);
      if (p.vencedor) confetes(g, confeteLista, t - coroaEm - 300);
      // Escurece para a parte do placar
      g.fillStyle = `rgba(14,14,36,${0.55 * saida(fase(t, inicioLinhas - 300, 600))})`;
      g.fillRect(-20, -20, LARGURA + 40, ALTURA + 40);

      const vencA = p.vencedor === 'a';
      const vencB = p.vencedor === 'b';
      const pc = fase(t, coroaEm, 900);
      const posA = 240 - (1 - elastico(fase(t, 300, 800))) * 600;
      const posB = 840 + (1 - elastico(fase(t, 350, 800))) * 600;
      const escA = 1 + (vencA ? 0.18 * saida(pc) : 0) - (vencB ? 0.12 * saida(pc) : 0);
      const escB = 1 + (vencB ? 0.18 * saida(pc) : 0) - (vencA ? 0.12 * saida(pc) : 0);
      const ladoFoto = (img: HTMLImageElement | null, s: Stats, x: number, esc: number, perdeu: boolean, venceu: boolean): void => {
        g.save();
        g.translate(x, 330);
        g.scale(esc, esc);
        if (venceu && pc > 0) {
          g.shadowColor = C.ouro;
          g.shadowBlur = 60 * pc;
        }
        foto(g, img, s, 0, 0, 118, venceu && pc > 0 ? C.ouro : C.branco);
        g.restore();
        if (perdeu && pc > 0) {
          g.save();
          g.globalAlpha = 0.5 * pc;
          g.fillStyle = C.noite;
          g.beginPath();
          g.arc(x, 330, 128 * esc, 0, Math.PI * 2);
          g.fill();
          g.restore();
        }
        texto(g, nomeDe(s), x, 520, 38, { alinhar: 'center', maxLarg: 380, alfa: fase(t, 900, 400) });
      };
      ladoFoto(imgA, a, posA, escA, vencB, vencA);
      ladoFoto(imgB, b, posB, escB, vencA, vencB);

      // VS
      const pv = fase(t, 1000, 300);
      if (pv > 0 && t < coroaEm + 200) {
        g.save();
        g.translate(LARGURA / 2, 375);
        const esc = 1 + (1 - saida(pv)) * 2.4;
        g.scale(esc, esc);
        texto(g, 'VS', 0, 0, 120, { alinhar: 'center', cor: C.ouro, alfa: pv * (1 - fase(t, coroaEm - 200, 400)) });
        g.restore();
      }

      // Placar que sobe a cada categoria
      let pa = 0;
      let pb = 0;
      p.categorias.forEach((c, i) => {
        const ini = inicioLinhas + i * passo;
        const pr = fase(t, ini, 380);
        if (pr <= 0) return;
        if (t > ini + 300) {
          if (c.a > c.b) pa++;
          else if (c.b > c.a) pb++;
        }
        const y = 712 + i * 72 + (1 - saida(pr)) * 40;
        texto(g, c.rotulo, LARGURA / 2, y, 30, { peso: 500, alinhar: 'center', alfa: pr * 0.8 });
        texto(g, c.texto(c.a), 110, y + 6, 50, { alinhar: 'left', cor: c.a > c.b ? C.ouro : C.branco, alfa: pr, maxLarg: 300 });
        texto(g, c.texto(c.b), LARGURA - 110, y + 6, 50, { alinhar: 'right', cor: c.b > c.a ? C.ouro : C.branco, alfa: pr, maxLarg: 300 });
      });
      if (t > inicioLinhas) texto(g, `${pa} × ${pb}`, LARGURA / 2, 630, 64, { alinhar: 'center', cor: C.ouro, alfa: fase(t, inicioLinhas, 300) });

      // Coroa cai no vencedor
      if (p.vencedor && pc > 0) {
        const x = vencA ? posA : posB;
        const y = -260 + (330 - 118 * 1.18 - 146 + 260) * elastico(pc);
        desenharCoroa(g, x, y, 150);
      }
      const titulo = p.vencedor ? `${nomeDe(vencA ? a : b)} levou o ano` : 'Empate técnico';
      const pt = fase(t, coroaEm + 500, 500);
      if (pt > 0) {
        g.save();
        g.translate(LARGURA / 2, 1196);
        const esc = 1 + (1 - saida(pt)) * 0.8;
        g.scale(esc, esc);
        texto(g, titulo, 0, 0, 76, { alinhar: 'center', cor: C.branco, alfa: pt, maxLarg: LARGURA - 120 });
        g.restore();
      }
      rodape(g, C.branco);
      g.restore();
    },
  };
}

export interface MembroCena { stats: Stats; img: HTMLImageElement | null; xp: number }

// Pódio do time: blocos sobem, fotos caem em cima, coroa no primeiro lugar.
export function cenaTime(membros: MembroCena[]): Cena {
  const confeteLista = criarConfetes(membros.reduce((a, m) => a + m.stats.total, 7));
  const podio = membros.slice(0, 3);
  const resto = membros.slice(3);
  const lugares = [1, 0, 2].filter((i) => i < podio.length);
  const alturas = [440, 320, 230];
  const largura = 280;
  const base = 1150;
  const coroaEm = 2700;
  return {
    duracao: 5800,
    desenhar(g, t) {
      g.fillStyle = C.violeta;
      g.fillRect(0, 0, LARGURA, ALTURA);
      fundoDeCommits(g, t, 21, C.branco);
      confetes(g, confeteLista, t - coroaEm);
      texto(g, 'O pódio do time', LARGURA / 2, 140 + (1 - saida(fase(t, 200, 500))) * 30, 64, { alinhar: 'center', alfa: fase(t, 200, 500) });
      lugares.forEach((pos, k) => {
        const m = podio[pos];
        const x = LARGURA / 2 + (k - (lugares.length - 1) / 2) * (largura + 24) - largura / 2;
        const atraso = [1300, 900, 600][pos];
        const sobe = elastico(fase(t, atraso, 700));
        const h = alturas[pos] * Math.max(0, sobe);
        const cor = [C.ouro, '#D7DCE8', '#E39B5B'][pos];
        g.fillStyle = cor;
        g.beginPath();
        g.roundRect(x, base - h, largura, h, 18);
        g.fill();
        if (sobe > 0.6) {
          texto(g, `${pos + 1}º`, x + largura / 2, base - h + 120, 104, { alinhar: 'center', cor: C.tinta, alfa: fase(t, atraso + 300, 300) });
          texto(g, `${fmt(m.xp)} XP`, x + largura / 2, base - h + 168, 32, { alinhar: 'center', cor: C.tinta, alfa: fase(t, atraso + 400, 300) });
        }
        const pf = fase(t, 1700 + pos * 180, 650);
        if (pf > 0) {
          const r = pos === 0 ? 96 : 78;
          const destino = base - alturas[pos] - r - 66;
          const cy = -200 + (destino + 200) * elastico(pf);
          foto(g, m.img, m.stats, x + largura / 2, cy, r, cor);
          texto(g, nomeDe(m.stats), x + largura / 2, base - alturas[pos] - 22, 30, { alinhar: 'center', maxLarg: largura, alfa: pf });
        }
      });
      // Coroa no primeiro lugar
      const pc = fase(t, coroaEm, 800);
      if (pc > 0 && podio.length) {
        const k = lugares.indexOf(0);
        const x = LARGURA / 2 + (k - (lugares.length - 1) / 2) * (largura + 24);
        const topo = base - alturas[0] - 96 * 2 - 66 - 100;
        desenharCoroa(g, x, -220 + (topo + 220) * elastico(pc), 140);
      }
      // Quarto e quinto lugares, pequenos, embaixo do título
      resto.forEach((m, i) => {
        const p = fase(t, 2300 + i * 150, 400);
        if (p <= 0) return;
        const x = LARGURA / 2 + (i - (resto.length - 1) / 2) * 260;
        g.save();
        g.globalAlpha = p;
        foto(g, m.img, m.stats, x - 70, 240, 38, C.branco);
        g.restore();
        texto(g, `${i + 4}º ${nomeDe(m.stats)}`, x - 22, 250, 26, { maxLarg: 190, alfa: p });
      });
      if (podio.length) {
        const pt = fase(t, coroaEm + 600, 500);
        if (pt > 0) {
          g.save();
          g.translate(LARGURA / 2, 1226);
          const esc = 1 + (1 - saida(pt)) * 0.7;
          g.scale(esc, esc);
          texto(g, `${nomeDe(podio[0].stats)} é o MVP do time`, 0, 0, 58, { alinhar: 'center', cor: C.ouro, alfa: pt, maxLarg: LARGURA - 120 });
          g.restore();
        }
      }
      texto(g, 'commitei', 84, 1300, 34);
      texto(g, 'joaocarpim.github.io/commitei', 996, 1300, 26, { peso: 500, alinhar: 'right', alfa: 0.75 });
    },
  };
}
