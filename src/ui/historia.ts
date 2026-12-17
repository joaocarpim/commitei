import type { Cartao } from '../core/tipos';
import type { Reacao } from '../core/humor';
import { mascoteSvg } from './mascote';
import { tocarHumor } from './vozes';
import { ALTURA, LARGURA, type Cena } from './final';

// Tela cheia: carregamento, cartões um por vez e a cena final animada com as ações no fim.

export interface ConteudoHistoria {
  cartoes: Cartao[];
  cena: Cena;
  acoes: HTMLElement;
  rotulo: string;
  /** Reação da estrela para cada cartão e para o final. */
  reacoes?: Reacao[];
  reacaoFinal?: Reacao;
}

export interface OpcoesHistoria {
  somLigado: () => boolean;
  ligarSom: (ligar: boolean) => void;
  pausarSom: (pausar: boolean) => void;
  bpm: () => number;
  baixar: (i: number) => Promise<void>;
  avisar: (texto: string) => void;
  aoCancelar: () => void;
  aoFechar: () => void;
}

export interface Historia {
  carregando: (titulo: string, detalhe?: string, pct?: number) => void;
  abrir: (conteudo: ConteudoHistoria, inicio?: number) => void;
  fechar: () => void;
  aberta: () => boolean;
}

// ---------- Interação com os cartões ----------
const NUMERO = /^(\d{1,3}(?:\.\d{3})+|\d+)(h| d|%|×)?$/;

// Monta o cartão em sequência e faz os números contarem do zero.
function animarCartao(raiz: HTMLElement): void {
  const svg = raiz.querySelector('svg');
  if (!svg) return;
  const filhos = [...svg.children].filter((el) => el.tagName !== 'defs' && el.tagName !== 'clipPath');
  filhos.slice(1).forEach((el, i) => {
    const alvo = el as SVGElement;
    alvo.style.animation = `montarCartao 0.55s ${Math.min(i * 28, 1100)}ms cubic-bezier(0.2, 0.8, 0.2, 1) both`;
  });
  const textos = [...svg.querySelectorAll('text')].filter((tx) => NUMERO.test((tx.textContent || '').trim()));
  for (const tx of textos) {
    const original = (tx.textContent || '').trim();
    const [, num, sufixo = ''] = original.match(NUMERO)!;
    const alvo = Number(num.replace(/\./g, ''));
    if (!Number.isFinite(alvo) || alvo < 2) continue;
    if (!sufixo && !num.includes('.') && alvo >= 2000 && alvo <= 2100) continue; // ano não conta
    const zeros = sufixo === 'h' ? 2 : 0;
    const inicio = performance.now() + 250;
    const passo = (agora: number): void => {
      const p = Math.max(0, Math.min(1, (agora - inicio) / 1000));
      const v = Math.round(alvo * (1 - Math.pow(1 - p, 3)));
      tx.textContent = `${String(v.toLocaleString('pt-BR')).padStart(zeros, '0')}${sufixo}`;
      if (p < 1 && tx.isConnected) requestAnimationFrame(passo);
      else tx.textContent = original;
    };
    requestAnimationFrame(passo);
  }
}

function comemorar(alvo: HTMLElement, x: number, y: number): void {
  const cores = ['#FFC529', '#FF3E8E', '#5BE49B', '#4F61F6', '#FFFFFF'];
  const caixa = alvo.getBoundingClientRect();
  for (let i = 0; i < 22; i++) {
    const p = document.createElement('i');
    p.className = 'estrela-voando';
    p.textContent = '★';
    const ang = (Math.PI * 2 * i) / 22;
    const dist = 90 + Math.random() * 110;
    p.style.left = `${x - caixa.left}px`;
    p.style.top = `${y - caixa.top}px`;
    p.style.color = cores[i % cores.length];
    p.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
    p.style.setProperty('--dy', `${Math.sin(ang) * dist}px`);
    alvo.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
  const selo = document.createElement('span');
  selo.className = 'comemorado';
  selo.textContent = ['Que ano!', 'Brabo!', 'Mito!', 'Sextou!', 'Commitou!', 'Lenda!'][Math.floor(Math.random() * 6)];
  selo.style.left = `${x - caixa.left}px`;
  selo.style.top = `${y - caixa.top}px`;
  alvo.appendChild(selo);
  setTimeout(() => selo.remove(), 1100);
  navigator.vibrate?.(25);
}

export function criarHistoria(o: OpcoesHistoria): Historia {
  const caixa = document.createElement('div');
  caixa.className = 'historia';
  caixa.hidden = true;
  caixa.setAttribute('role', 'dialog');
  caixa.setAttribute('aria-modal', 'true');
  caixa.setAttribute('aria-label', 'Seu ano, cartão por cartão');
  caixa.innerHTML = `
    <div class="h-barras" aria-hidden="true"></div>
    <div class="h-meio">
      <div class="h-palco"></div>
      <button class="h-toque h-ant" type="button" aria-label="Anterior"></button>
      <button class="h-toque h-prox" type="button" aria-label="Próximo"></button>
      <div class="h-carregando" hidden>
        <div class="trilho" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
        <p class="h-car-titulo"></p>
        <div class="barra-progresso"><span></span></div>
        <p class="h-car-detalhe"></p>
        <button type="button" class="botao fantasma pequeno" data-h="cancelar">Cancelar</button>
      </div>
    </div>
    <div class="h-mascote" hidden>
      <div class="h-m-figura"></div>
      <p class="h-m-fala"></p>
    </div>
    <div class="h-acoes" hidden></div>
    <div class="h-controles">
      <button type="button" class="botao fantasma" data-h="pausar">Pausar</button>
      <button type="button" class="botao fantasma" data-h="som">Com trilha</button>
      <button type="button" class="botao" data-h="baixar">Baixar este</button>
      <button type="button" class="botao fantasma" data-h="fechar">Fechar</button>
    </div>
    <p class="h-dica">Toque nos lados para navegar, segure para pausar e toque duas vezes para comemorar.</p>`;
  document.body.appendChild(caixa);
  const $ = <T extends HTMLElement>(sel: string): T => caixa.querySelector<T>(sel)!;
  const palco = $<HTMLElement>('.h-palco');
  const barras = $<HTMLElement>('.h-barras');
  const carregar = $<HTMLElement>('.h-carregando');
  const acoes = $<HTMLElement>('.h-acoes');
  const mascote = $<HTMLElement>('.h-mascote');
  const figura = $<HTMLElement>('.h-m-figura');
  const fala = $<HTMLElement>('.h-m-fala');
  let humorAtual = '';
  function reagir(reacao: Reacao | undefined): void {
    mascote.hidden = !reacao;
    if (!reacao) return;
    fala.textContent = reacao.fala;
    const mudou = reacao.humor !== humorAtual;
    if (mudou) {
      humorAtual = reacao.humor;
      figura.innerHTML = mascoteSvg(reacao.humor, 'h');
      figura.dataset.humor = reacao.humor;
    }
    // Pulinho a cada cartão; quando o humor muda, um giro com pulo.
    mascote.classList.remove('reagiu', 'mudou');
    void mascote.offsetWidth;
    mascote.classList.add(mudou ? 'mudou' : 'reagiu');
    // A estrela fala junto: um som para cada expressão, só com o som ligado.
    if (o.somLigado()) tocarHumor(reacao.humor);
    requestAnimationFrame(posicionarMascote);
  }

  // Em telas largas, a estrela fica grande ao lado do cartão; sem espaço, volta para baixo dele.
  function posicionarMascote(): void {
    if (mascote.hidden || caixa.hidden) return;
    const r = palco.getBoundingClientRect();
    const livre = window.innerWidth - r.right;
    const cabe = livre >= 260 && r.height > 300;
    caixa.classList.toggle('mascote-ao-lado', cabe);
    if (!cabe) { mascote.style.left = ''; mascote.style.top = ''; mascote.style.width = ''; return; }
    // Sair da faixa de baixo deixa o cartão maior: mede de novo depois de trocar a classe.
    const r2 = palco.getBoundingClientRect();
    const largura = Math.min(300, window.innerWidth - r2.right - 48);
    if (largura < 150) { caixa.classList.remove('mascote-ao-lado'); mascote.style.left = ''; mascote.style.top = ''; mascote.style.width = ''; return; }
    mascote.style.width = `${largura}px`;
    mascote.style.left = `${r2.right + 24}px`;
    mascote.style.top = `${r2.top + r2.height * 0.45}px`;
  }
  window.addEventListener('resize', () => requestAnimationFrame(posicionarMascote));
  const botao = (nome: string): HTMLButtonElement => $<HTMLButtonElement>(`[data-h="${nome}"]`);
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let conteudo: ConteudoHistoria | null = null;
  let i = 0;
  let pausado = false;
  let decorrido = 0;
  let ultimo = 0;
  let quadro = 0;
  let foco: Element | null = null;
  let canvas: HTMLCanvasElement | null = null;
  let tCena = 0;
  let acoesVisiveis = false;

  const total = (): number => (conteudo ? conteudo.cartoes.length + 1 : 0);
  const naCena = (): boolean => !!conteudo && i === conteudo.cartoes.length;
  const duracao = (): number => {
    if (naCena()) return conteudo!.cena.duracao;
    return o.somLigado() ? (8 * 60000) / o.bpm() : 5200;
  };

  function rotuloSom(): void {
    botao('som').textContent = o.somLigado() ? 'Sem som' : 'Com trilha';
  }

  function barrasHtml(): void {
    barras.innerHTML = Array.from({ length: total() }, (_, k) => `<span class="h-barra"><span style="width:${k < i ? 100 : 0}%"></span></span>`).join('');
  }

  function mostrar(novo: number): void {
    if (!conteudo) return;
    i = Math.max(0, Math.min(total() - 1, novo));
    decorrido = 0;
    acoesVisiveis = false;
    acoes.hidden = true;
    caixa.classList.remove('com-acoes');
    botao('baixar').hidden = naCena();
    caixa.classList.toggle('na-cena', naCena());
    if (naCena()) {
      tCena = 0;
      palco.innerHTML = `<div class="h-cartao h-cena${reduzir ? '' : ' entrar'}"><canvas width="${LARGURA}" height="${ALTURA}" aria-label="Animação final: ${conteudo.rotulo}"></canvas></div>`;
      canvas = palco.querySelector('canvas');
      acoes.replaceChildren(conteudo.acoes);
      reagir(conteudo.reacaoFinal);
    } else {
      canvas = null;
      const c = conteudo.cartoes[i];
      palco.innerHTML = `<div class="h-cartao${reduzir ? '' : ' entrar'}" role="img" aria-label="Cartão ${i + 1} de ${conteudo.cartoes.length}: ${c.titulo}">${c.svg}</div>`;
      if (!reduzir) animarCartao(palco.firstElementChild as HTMLElement);
      reagir(conteudo.reacoes?.[i]);
    }
    barrasHtml();
  }

  function mostrarAcoes(): void {
    if (acoesVisiveis) return;
    acoesVisiveis = true;
    acoes.hidden = false;
    caixa.classList.add('com-acoes');
    acoes.querySelector<HTMLElement>('button')?.focus({ preventScroll: true });
  }

  function passo(agora: number): void {
    if (!ultimo) ultimo = agora;
    const dt = Math.min(100, agora - ultimo);
    ultimo = agora;
    if (conteudo && !pausado) {
      decorrido += dt;
      const cheio = barras.children[i]?.firstElementChild as HTMLElement | null;
      if (cheio) cheio.style.width = `${Math.min(100, (decorrido / duracao()) * 100)}%`;
      if (naCena()) {
        tCena += dt;
        if (tCena >= conteudo.cena.duracao) mostrarAcoes();
      } else if (decorrido >= duracao()) {
        mostrar(i + 1);
      }
    }
    if (canvas && conteudo) {
      const g = canvas.getContext('2d');
      if (g) conteudo.cena.desenhar(g, reduzir ? conteudo.cena.duracao : tCena);
    }
    quadro = requestAnimationFrame(passo);
  }

  function pausar(valor: boolean): void {
    pausado = valor;
    botao('pausar').textContent = pausado ? 'Continuar' : 'Pausar';
    o.pausarSom(pausado);
  }

  function exibir(): void {
    if (caixa.hidden) {
      foco = document.activeElement;
      caixa.hidden = false;
      document.body.classList.add('travado');
    }
  }

  function carregando(titulo: string, detalhe = '', pct = 4): void {
    exibir();
    if (conteudo) {
      conteudo = null;
      cancelAnimationFrame(quadro);
      palco.innerHTML = '';
      barras.innerHTML = '';
    }
    carregar.hidden = false;
    caixa.classList.add('esperando');
    $<HTMLElement>('.h-car-titulo').textContent = titulo;
    $<HTMLElement>('.h-car-detalhe').textContent = detalhe;
    $<HTMLElement>('.h-carregando .barra-progresso span').style.width = `${Math.max(4, Math.min(100, pct))}%`;
    if (!caixa.contains(document.activeElement)) botao('cancelar').focus({ preventScroll: true });
  }

  function abrir(c: ConteudoHistoria, inicio = 0): void {
    exibir();
    conteudo = c;
    carregar.hidden = true;
    caixa.classList.remove('esperando');
    pausado = false;
    botao('pausar').textContent = 'Pausar';
    rotuloSom();
    mostrar(inicio);
    ultimo = 0;
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(passo);
    botao('fechar').focus({ preventScroll: true });
  }

  function fechar(): void {
    if (caixa.hidden) return;
    caixa.hidden = true;
    document.body.classList.remove('travado');
    cancelAnimationFrame(quadro);
    if (pausado) o.pausarSom(false);
    palco.innerHTML = '';
    acoes.hidden = true;
    caixa.classList.remove('com-acoes');
    conteudo = null;
    if (foco instanceof HTMLElement) foco.focus({ preventScroll: true });
    o.aoFechar();
  }

  // Toque simples navega; segurar pausa; toque duplo comemora.
  let segurando = 0;
  let segurou = false;
  let ultimoToque = 0;
  let timerToque = 0;
  const avancar = (): void => {
    if (naCena()) { tCena = conteudo!.cena.duracao; mostrarAcoes(); }
    else mostrar(i + 1);
  };
  let fimSegurar = 0;
  const segurouRecente = (): boolean => Date.now() - fimSegurar < 80;
  for (const lado of ['.h-ant', '.h-prox']) {
    const b = $<HTMLButtonElement>(lado);
    b.addEventListener('pointerdown', () => {
      segurou = false;
      clearTimeout(segurando);
      segurando = window.setTimeout(() => { segurou = true; if (!pausado) { pausar(true); caixa.classList.add('segurando'); } }, 260);
    });
    const soltar = (): void => {
      clearTimeout(segurando);
      if (segurou) { segurou = false; fimSegurar = Date.now(); caixa.classList.remove('segurando'); pausar(false); }
    };
    b.addEventListener('pointerup', soltar);
    b.addEventListener('pointerleave', soltar);
    b.addEventListener('click', (e) => {
      if (e.detail > 0 && segurouRecente()) return;
      const agora = Date.now();
      if (agora - ultimoToque < 300 && e.detail > 0) {
        clearTimeout(timerToque);
        ultimoToque = 0;
        const cartao = palco.querySelector<HTMLElement>('.h-cartao');
        if (cartao && !reduzir) comemorar(cartao, e.clientX, e.clientY);
        return;
      }
      ultimoToque = agora;
      const acao = lado === '.h-ant' ? () => mostrar(i - 1) : avancar;
      if (e.detail === 0) { acao(); return; } // teclado: sem esperar
      timerToque = window.setTimeout(acao, 260);
    });
  }
  botao('pausar').addEventListener('click', () => pausar(!pausado));
  botao('som').addEventListener('click', () => { o.ligarSom(!o.somLigado()); rotuloSom(); });
  botao('baixar').addEventListener('click', (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    b.disabled = true;
    o.baixar(i).catch((er: Error) => o.avisar(er.message)).finally(() => { b.disabled = false; });
  });
  botao('fechar').addEventListener('click', fechar);
  botao('cancelar').addEventListener('click', () => { o.aoCancelar(); fechar(); });
  caixa.addEventListener('keydown', (e) => {
    const alvo = e.target as HTMLElement;
    if (e.key === 'Escape') { fechar(); return; }
    if (alvo.tagName === 'INPUT') return;
    if (e.key === 'ArrowRight') avancar();
    else if (e.key.toLowerCase() === 'c') { const c = palco.querySelector<HTMLElement>('.h-cartao'); if (c && !reduzir) { const r = c.getBoundingClientRect(); comemorar(c, r.left + r.width / 2, r.top + r.height / 2); } }
    else if (e.key === 'ArrowLeft') mostrar(i - 1);
    else if (e.key === ' ' && alvo.tagName !== 'BUTTON') { e.preventDefault(); pausar(!pausado); }
    else if (e.key === 'Tab') {
      const focaveis = [...caixa.querySelectorAll<HTMLElement>('button, input')].filter((el) => el.offsetParent !== null && !el.classList.contains('h-toque'));
      const primeiro = focaveis[0];
      const fim = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); fim.focus(); }
      else if (!e.shiftKey && document.activeElement === fim) { e.preventDefault(); primeiro.focus(); }
    }
  });

  return { carregando, abrir, fechar, aberta: () => !caixa.hidden };
}
