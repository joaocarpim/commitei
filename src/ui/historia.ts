import type { Cartao } from '../core/tipos';
import { ALTURA, LARGURA, type Cena } from './final';

// Tela cheia: carregamento, cartões um por vez e a cena final animada com as ações no fim.

export interface ConteudoHistoria {
  cartoes: Cartao[];
  cena: Cena;
  acoes: HTMLElement;
  rotulo: string;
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
    <div class="h-acoes" hidden></div>
    <div class="h-controles">
      <button type="button" class="botao fantasma" data-h="pausar">Pausar</button>
      <button type="button" class="botao fantasma" data-h="som">Com trilha</button>
      <button type="button" class="botao" data-h="baixar">Baixar este</button>
      <button type="button" class="botao fantasma" data-h="fechar">Fechar</button>
    </div>
    <p class="h-dica">Toque nos lados ou use as setas. Espaço pausa, Esc sai.</p>`;
  document.body.appendChild(caixa);
  const $ = <T extends HTMLElement>(sel: string): T => caixa.querySelector<T>(sel)!;
  const palco = $<HTMLElement>('.h-palco');
  const barras = $<HTMLElement>('.h-barras');
  const carregar = $<HTMLElement>('.h-carregando');
  const acoes = $<HTMLElement>('.h-acoes');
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
    } else {
      canvas = null;
      const c = conteudo.cartoes[i];
      palco.innerHTML = `<div class="h-cartao${reduzir ? '' : ' entrar'}" role="img" aria-label="Cartão ${i + 1} de ${conteudo.cartoes.length}: ${c.titulo}">${c.svg}</div>`;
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

  $('.h-ant').addEventListener('click', () => mostrar(i - 1));
  $('.h-prox').addEventListener('click', () => {
    if (naCena()) { tCena = conteudo!.cena.duracao; mostrarAcoes(); }
    else mostrar(i + 1);
  });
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
    if (e.key === 'ArrowRight') $<HTMLButtonElement>('.h-prox').click();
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
