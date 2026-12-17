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

function cenaPlacarVersus(a: Stats, b: Stats, imgA: HTMLImageElement | null, imgB: HTMLImageElement | null): Cena {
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
function cenaPodioTime(membros: MembroCena[]): Cena {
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

// ---------- Corrida espacial do time ----------
// Cada pessoa num foguete. Todos decolam juntos e sobem pelo céu, atmosfera, Lua, Marte e galáxia.
// O combustível de cada um é proporcional à colocação: o último lugar fica sem combustível primeiro,
// apaga o motor e cai; o último foguete que sobra chega à galáxia e abre o pódio.

const IGNICAO = 1500; // fim da contagem 3, 2, 1
const CHEGADA = 10000; // o campeão chega na galáxia
const PODIO = 10700; // começa o pódio
const ESCALA = 6200; // pixels por unidade de altitude
const Y_PACK = 860; // onde os foguetes que ainda voam ficam na tela

const ETAPAS: [number, string][] = [[0, 'Céu'], [0.18, 'Atmosfera'], [0.38, 'Lua'], [0.58, 'Marte'], [0.8, 'Galáxia']];
const CEU: [number, [number, number, number]][] = [[0, [143, 211, 255]], [0.18, [59, 123, 232]], [0.38, [27, 37, 128]], [0.58, [18, 15, 69]], [0.8, [11, 8, 38]], [1, [7, 5, 26]]];

function etapaDe(alt: number): string {
  let nome = ETAPAS[0][1];
  for (const [a, n] of ETAPAS) if (alt >= a) nome = n;
  return nome;
}

function corDoCeu(alt: number): string {
  for (let i = 0; i < CEU.length - 1; i++) {
    const [a0, c0] = CEU[i];
    const [a1, c1] = CEU[i + 1];
    if (alt <= a1) {
      const k = limitar((alt - a0) / (a1 - a0));
      return `rgb(${c0.map((v, j) => Math.round(v + (c1[j] - v) * k)).join(',')})`;
    }
  }
  return `rgb(${CEU[CEU.length - 1][1].join(',')})`;
}

// Altitude da câmera (e de quem ainda voa): começa devagar e vai embalando.
function altitude(t: number): number {
  const p = limitar((t - IGNICAO) / (CHEGADA - IGNICAO));
  return Math.pow(p, 1.25);
}
const velocidade = (t: number): number => (altitude(t + 1) - altitude(t - 1)) / 2;

interface Foguete { m: MembroCena; rank: number; x: number; cor: string; apaga: number }

function janela(g: CanvasRenderingContext2D, img: HTMLImageElement | null, s: Stats, cx: number, cy: number, r: number, anel: string): void {
  g.save();
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.save();
  g.clip();
  if (img && img.complete && img.naturalWidth) g.drawImage(img, cx - r, cy - r, r * 2, r * 2);
  else {
    g.fillStyle = C.tinta;
    g.fillRect(cx - r, cy - r, r * 2, r * 2);
    texto(g, (s.usuario || s.nome || '?').slice(0, 2).toUpperCase(), cx, cy + r * 0.34, r * 0.95, { alinhar: 'center' });
  }
  g.restore();
  g.lineWidth = 6;
  g.strokeStyle = anel;
  g.stroke();
  g.restore();
}

function desenharFoguete(g: CanvasRenderingContext2D, f: Foguete, x: number, y: number, angulo: number, motor: number, t: number): void {
  g.save();
  g.translate(x, y);
  g.rotate(angulo);
  // Chama
  if (motor > 0) {
    const pisca = 0.75 + 0.25 * Math.sin(t * 0.05 + f.rank * 2) + 0.12 * Math.sin(t * 0.13 + f.rank);
    const comp = (70 + 40 * pisca) * motor;
    const grad = g.createLinearGradient(0, 70, 0, 70 + comp);
    grad.addColorStop(0, '#FFF6C9');
    grad.addColorStop(0.35, C.ouro);
    grad.addColorStop(1, 'rgba(255,90,40,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(-22, 68);
    g.quadraticCurveTo(0, 70 + comp * 1.1, 22, 68);
    g.closePath();
    g.fill();
  }
  // Aletas
  g.fillStyle = f.cor;
  g.beginPath(); g.moveTo(-34, 20); g.lineTo(-62, 78); g.lineTo(-34, 66); g.closePath(); g.fill();
  g.beginPath(); g.moveTo(34, 20); g.lineTo(62, 78); g.lineTo(34, 66); g.closePath(); g.fill();
  // Corpo
  g.fillStyle = C.gelo;
  g.beginPath();
  g.moveTo(0, -112);
  g.bezierCurveTo(46, -80, 38, -20, 36, 68);
  g.lineTo(-36, 68);
  g.bezierCurveTo(-38, -20, -46, -80, 0, -112);
  g.closePath();
  g.fill();
  // Faixa com a cor da pessoa e bico
  g.fillStyle = f.cor;
  g.fillRect(-37, 34, 74, 16);
  g.beginPath();
  g.moveTo(0, -112);
  g.bezierCurveTo(20, -98, 28, -86, 31, -74);
  g.lineTo(-31, -74);
  g.bezierCurveTo(-28, -86, -20, -98, 0, -112);
  g.closePath();
  g.fill();
  g.restore();
  // A janela fica sempre de pé, para a foto não virar de ponta-cabeça.
  const jx = x + Math.sin(angulo) * 34;
  const jy = y - Math.cos(angulo) * 34;
  janela(g, f.m.img, f.m.stats, jx, jy, 26, f.cor);
}

function fumaca(g: CanvasRenderingContext2D, x: number, y: number, t: number, semente: number, cor: string, sobe: boolean): void {
  const r = gerador(semente);
  for (let k = 0; k < 10; k++) {
    const vida = ((t * 0.0016 + k / 10 + r()) % 1);
    const dy = (sobe ? -1 : 1) * (70 + vida * 260);
    const raio = 10 + vida * 34;
    g.globalAlpha = (1 - vida) * 0.35;
    g.fillStyle = cor;
    g.beginPath();
    g.arc(x + (r() - 0.5) * 40 * vida, y + dy, raio, 0, Math.PI * 2);
    g.fill();
  }
  g.globalAlpha = 1;
}

function cenaFoguetes(membros: MembroCena[], { titulo = 'Corrida espacial do time', empate = false } = {}): Cena {
  const n = membros.length;
  const cores = [C.ouro, C.rosa, C.verde, '#FF6A2B', C.branco];
  // Quem fica sem combustível primeiro é o último lugar; o campeão nunca apaga.
  const foguetes: Foguete[] = membros.map((m, rank) => ({
    m, rank,
    x: n === 1 ? LARGURA / 2 : 170 + (rank * (LARGURA - 340)) / (n - 1),
    cor: cores[rank % cores.length],
    // No duelo, o perdedor cai em Marte, para dar tempo de ver o vencedor seguir sozinho.
    apaga: rank === 0 || empate ? Infinity : n === 2 ? CHEGADA - 2400 : CHEGADA - 900 - (rank - 1) * Math.min(1700, 6000 / Math.max(1, n - 1)),
  }));
  // Embaralha as pistas para a posição na tela não entregar o resultado.
  const pistas = foguetes.map((f) => f.x);
  const r = gerador(membros.reduce((a, m) => a + m.stats.total, 11));
  for (let i = pistas.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pistas[i], pistas[j]] = [pistas[j], pistas[i]]; }
  foguetes.forEach((f, i) => { f.x = pistas[i]; });

  const espaco = n <= 1 ? 400 : (LARGURA - 340) / (n - 1);
  const estrelas = Array.from({ length: 170 }, () => ({ x: r() * LARGURA, y: r() * ALTURA, z: 0.3 + r() * 0.9, tam: 1 + r() * 2.4 }));
  const nuvens = Array.from({ length: 9 }, (_, i) => ({ x: r() * LARGURA, alt: 0.03 + i * 0.026 + r() * 0.01, larg: 180 + r() * 220 }));
  const brilho = (alt: number) => limitar((alt - 0.14) / 0.22);

  // Onde cada foguete está: voando junto com a câmera ou caindo depois de apagar.
  function posicao(f: Foguete, t: number): { y: number; angulo: number; motor: number } {
    const balanco = Math.sin(t * 0.0021 + f.rank * 1.9) * 22 + Math.sin(t * 0.0009 + f.rank) * 14;
    const subida = t < IGNICAO ? 0 : 1;
    if (f.apaga === Infinity && t > CHEGADA - 500) {
      const dt = t - (CHEGADA - 500);
      return { y: Y_PACK + balanco - dt * dt * 0.0032, angulo: 0, motor: 1.3 };
    }
    if (t < f.apaga) return { y: Y_PACK + balanco * subida, angulo: Math.sin(t * 0.003 + f.rank) * 0.04 * subida, motor: t < IGNICAO - 500 ? 0 : limitar((t - (IGNICAO - 500)) / 500) };
    const dt = t - f.apaga;
    const queda = 0.5 * 0.0011 * dt * dt + (altitude(t) - altitude(f.apaga)) * ESCALA - velocidade(f.apaga) * ESCALA * dt;
    return { y: Y_PACK + Math.sin(f.apaga * 0.0021 + f.rank * 1.9) * 22 + queda, angulo: Math.min(Math.PI * 0.85, dt * 0.0014) * (f.x < LARGURA / 2 ? -1 : 1), motor: limitar(1 - dt / 220) };
  }

  return {
    duracao: PODIO,
    desenhar(g, t) {
      const alt = altitude(t);
      g.fillStyle = corDoCeu(alt);
      g.fillRect(0, 0, LARGURA, ALTURA);

      // Estrelas aparecem a partir da atmosfera, com profundidade.
      const b = brilho(alt);
      if (b > 0) {
        g.fillStyle = C.branco;
        for (const e of estrelas) {
          const y = (e.y + alt * ESCALA * 0.18 * e.z) % ALTURA;
          g.globalAlpha = b * (0.45 + 0.55 * Math.abs(Math.sin(t * 0.002 * e.z + e.x)));
          g.fillRect(e.x, y, e.tam, e.tam);
        }
        g.globalAlpha = 1;
      }

      // Galáxia no fim da viagem.
      const galaxia = limitar((alt - 0.78) / 0.2);
      if (galaxia > 0) {
        const gy = 330 + (1 - galaxia) * -500;
        const neb = g.createRadialGradient(LARGURA / 2, gy, 10, LARGURA / 2, gy, 420);
        neb.addColorStop(0, `rgba(255,200,255,${0.55 * galaxia})`);
        neb.addColorStop(0.4, `rgba(109,59,242,${0.4 * galaxia})`);
        neb.addColorStop(1, 'rgba(7,5,26,0)');
        g.fillStyle = neb;
        g.fillRect(0, 0, LARGURA, ALTURA);
        const gr = gerador(5);
        for (let k = 0; k < 420; k++) {
          const braco = k % 2;
          const d = gr() * 380;
          const ang = d * 0.018 + braco * Math.PI + t * 0.00018 + (gr() - 0.5) * 0.5;
          g.globalAlpha = galaxia * (1 - d / 420) * 0.9;
          g.fillStyle = gr() > 0.8 ? C.ouro : C.branco;
          g.fillRect(LARGURA / 2 + Math.cos(ang) * d, gy + Math.sin(ang) * d * 0.45, 2.4, 2.4);
        }
        g.globalAlpha = 1;
      }

      // Lua e Marte passando ao lado.
      const corpoCeleste = (altCorpo: number, x: number, raio: number, desenho: (cx: number, cy: number) => void) => {
        const cy = Y_PACK - 260 - (altCorpo - alt) * ESCALA * 0.5;
        if (cy > -raio - 40 && cy < ALTURA + raio + 40) desenho(x, cy);
      };
      corpoCeleste(0.48, 830, 150, (cx, cy) => {
        g.fillStyle = '#E9E6DA';
        g.beginPath(); g.arc(cx, cy, 150, 0, Math.PI * 2); g.fill();
        g.fillStyle = '#CFCABA';
        [[-50, -30, 30], [40, 20, 22], [-10, 60, 18], [60, -60, 14], [-70, 50, 12]].forEach(([dx, dy, rr]) => { g.beginPath(); g.arc(cx + dx, cy + dy, rr, 0, Math.PI * 2); g.fill(); });
      });
      corpoCeleste(0.69, 230, 125, (cx, cy) => {
        const grad = g.createRadialGradient(cx - 40, cy - 40, 10, cx, cy, 125);
        grad.addColorStop(0, '#FF9A5C');
        grad.addColorStop(1, '#B8401F');
        g.fillStyle = grad;
        g.beginPath(); g.arc(cx, cy, 125, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(120,30,10,0.35)';
        g.lineWidth = 10;
        [-40, 10, 55].forEach((dy) => { g.beginPath(); g.ellipse(cx, cy + dy, 110, 14, -0.15, 0, Math.PI * 2); g.stroke(); });
      });

      // Nuvens no começo.
      g.fillStyle = 'rgba(255,255,255,0.85)';
      for (const nv of nuvens) {
        const cy = Y_PACK + 60 - (nv.alt - alt) * ESCALA * 0.7;
        if (cy < -80 || cy > ALTURA + 80) continue;
        g.beginPath();
        g.ellipse(nv.x, cy, nv.larg / 2, 34, 0, 0, Math.PI * 2);
        g.ellipse(nv.x - nv.larg * 0.22, cy - 24, nv.larg * 0.22, 30, 0, 0, Math.PI * 2);
        g.ellipse(nv.x + nv.larg * 0.18, cy - 18, nv.larg * 0.2, 26, 0, 0, Math.PI * 2);
        g.fill();
      }

      // Chão e plataforma, que ficam para trás.
      const chao = Y_PACK + 150 + alt * ESCALA;
      if (chao < ALTURA + 40) {
        g.fillStyle = '#2E7D4F';
        g.fillRect(0, chao, LARGURA, ALTURA - chao + 40);
        g.fillStyle = '#5A5F73';
        foguetes.forEach((f) => g.fillRect(f.x - 60, chao - 12, 120, 14));
      }

      // Foguetes: primeiro os que caem (atrás), depois os que voam.
      const estados = foguetes.map((f) => ({ f, ...posicao(f, t) }));
      estados.sort((a, b2) => Number(t < b2.f.apaga) - Number(t < a.f.apaga));
      for (const e of estados) {
        if (e.y > ALTURA + 260 || e.y < -320) continue;
        const caindo = t >= e.f.apaga;
        if (t > IGNICAO - 400) fumaca(g, e.f.x, e.y, t, e.f.rank * 7 + 3, caindo ? '#9BA0B5' : '#FFFFFF', caindo);
        desenharFoguete(g, e.f, e.f.x, e.y, e.angulo, e.motor, t);
        if (!caindo) {
          // Nome e combustível.
          texto(g, nomeDe(e.f.m.stats), e.f.x, e.y + 196, 24, { alinhar: 'center', maxLarg: espaco - 18 });
          const comb = e.f.apaga === Infinity ? 1 - 0.85 * limitar((t - IGNICAO) / (CHEGADA - IGNICAO)) : 1 - limitar((t - IGNICAO) / (e.f.apaga - IGNICAO));
          g.fillStyle = 'rgba(255,255,255,0.25)';
          g.fillRect(e.f.x + 74, e.y - 50, 12, 110);
          g.fillStyle = comb < 0.25 ? C.rosa : C.verde;
          g.fillRect(e.f.x + 74, e.y - 50 + 110 * (1 - comb), 12, 110 * comb);
        }
      }

      // Contagem regressiva.
      if (t < IGNICAO + 500) {
        const passo = Math.floor(t / 400);
        const rotulo = t < 1200 ? String(3 - passo) : 'Decolar!';
        const p = t < 1200 ? (t % 400) / 400 : fase(t, 1200, 800);
        const alfa = t < 1200 ? 1 : 1 - fase(t, 1500, 500);
        g.save();
        g.translate(LARGURA / 2, 520);
        const esc = 1.35 - 0.35 * saida(Math.min(1, p * 2.2));
        g.scale(esc, esc);
        g.globalAlpha = alfa * 0.55;
        g.fillStyle = C.tinta;
        g.beginPath();
        if (rotulo.length > 2) g.roundRect(-200, -110, 400, 140, 70);
        else g.arc(0, -52, 128, 0, Math.PI * 2);
        g.fill();
        g.globalAlpha = 1;
        texto(g, rotulo, 0, 0, rotulo.length > 2 ? 64 : 150, { alinhar: 'center', cor: C.ouro, alfa });
        g.restore();
      }

      // Título e etapa atual.
      g.save();
      g.globalAlpha = fase(t, 100, 400);
      g.fillStyle = 'rgba(21,21,43,0.55)';
      g.beginPath(); g.roundRect(LARGURA / 2 - 300, 56, 600, 66, 33); g.fill();
      g.restore();
      texto(g, titulo, LARGURA / 2, 102, 40, { alinhar: 'center', alfa: fase(t, 100, 400) });
      if (t > IGNICAO) {
        const etapa = etapaDe(alt);
        g.fillStyle = 'rgba(0,0,0,0.35)';
        g.beginPath(); g.roundRect(LARGURA / 2 - 150, 138, 300, 58, 29); g.fill();
        texto(g, etapa, LARGURA / 2, 178, 32, { alinhar: 'center', cor: C.ouro });
      }

      // Quem já ficou pelo caminho.
      const caidos = foguetes.filter((f) => t >= f.apaga).sort((a, b2) => b2.rank - a.rank);
      caidos.forEach((f, i) => {
        const p = fase(t, f.apaga, 350);
        const y = 250 + i * 54;
        g.save();
        g.globalAlpha = p;
        g.fillStyle = 'rgba(0,0,0,0.4)';
        g.beginPath(); g.roundRect(60, y - 36, 600, 48, 24); g.fill();
        g.restore();
        texto(g, `${f.rank + 1}º  ${nomeDe(f.m.stats)} ficou sem combustível em ${etapaDe(altitude(f.apaga))}`.replace('em Atmosfera', 'na Atmosfera').replace('em Lua', 'na Lua').replace('em Galáxia', 'na Galáxia').replace('em Céu', 'no Céu'), 84, y, 24, { alfa: p, maxLarg: 560 });
      });

      // Chegada: o campeão some para cima e a tela brilha.
      if (t > CHEGADA - 200) {
        const flash = fase(t, CHEGADA + 100, 250) - fase(t, CHEGADA + 400, 300);
        texto(g, empate ? 'Empate! Os dois chegaram na galáxia' : `${nomeDe(membros[0].stats)} chegou na galáxia!`, LARGURA / 2, 1160, 56, { alinhar: 'center', cor: C.ouro, alfa: fase(t, CHEGADA - 200, 300) });
        if (flash > 0) {
          g.fillStyle = `rgba(255,255,255,${flash})`;
          g.fillRect(0, 0, LARGURA, ALTURA);
        }
      }
      texto(g, 'commitei', 84, 1300, 34);
    },
  };
}

// Final do time: corrida de foguetes e, depois, o pódio.
export function cenaTime(membros: MembroCena[]): Cena {
  const corrida = cenaFoguetes(membros);
  const podio = cenaPodioTime(membros);
  return {
    duracao: corrida.duracao + podio.duracao,
    desenhar(g, t) {
      if (t < corrida.duracao) { corrida.desenhar(g, t); return; }
      podio.desenhar(g, t - corrida.duracao);
      // Transição: o branco do flash se desfaz sobre o pódio.
      const resto = 1 - fase(t, corrida.duracao, 450);
      if (resto > 0) { g.fillStyle = `rgba(255,255,255,${resto})`; g.fillRect(0, 0, LARGURA, ALTURA); }
    },
  };
}

// Final do duelo: a corrida de dois foguetes e, depois, o placar com a coroa.
export function cenaVersus(a: Stats, b: Stats, imgA: HTMLImageElement | null, imgB: HTMLImageElement | null): Cena {
  const p = placar(a, b);
  const ladoA = { stats: a, img: imgA, xp: 0 };
  const ladoB = { stats: b, img: imgB, xp: 0 };
  const corrida = cenaFoguetes(p.vencedor === 'b' ? [ladoB, ladoA] : [ladoA, ladoB], { titulo: 'Corrida espacial do duelo', empate: p.vencedor === null });
  const final = cenaPlacarVersus(a, b, imgA, imgB);
  return {
    duracao: corrida.duracao + final.duracao,
    desenhar(g, t) {
      if (t < corrida.duracao) { corrida.desenhar(g, t); return; }
      final.desenhar(g, t - corrida.duracao);
      const resto = 1 - fase(t, corrida.duracao, 450);
      if (resto > 0) { g.fillStyle = `rgba(255,255,255,${resto})`; g.fillRect(0, 0, LARGURA, ALTURA); }
    },
  };
}
