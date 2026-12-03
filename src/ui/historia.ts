import type { Cartao } from '../core/tipos';
import type { Tocador } from './som';

// Modo história: um cartão por vez, em tela cheia, trocando a cada dois compassos da trilha.

export interface OpcoesHistoria {
  cartoes: () => Cartao[];
  tocador: () => Tocador;
  bpm: () => number;
  baixar: (i: number) => Promise<void>;
  avisar: (texto: string) => void;
}

export function criarHistoria(o: OpcoesHistoria): { abrir: (inicio: number, comSom: boolean) => void; fechar: () => void } {
  const caixa = document.createElement('div');
  caixa.className = 'historia';
  caixa.hidden = true;
  caixa.setAttribute('role', 'dialog');
  caixa.setAttribute('aria-modal', 'true');
  caixa.setAttribute('aria-label', 'Seu ano, cartão por cartão');
  caixa.innerHTML = `
    <div class="h-barras" aria-hidden="true"></div>
    <div class="h-meio"><div class="h-palco"></div>
      <button class="h-toque h-ant" type="button" aria-label="Cartão anterior"></button>
      <button class="h-toque h-prox" type="button" aria-label="Próximo cartão"></button></div>
    <div class="h-controles">
      <button type="button" class="botao fantasma" data-h="pausar">Pausar</button>
      <button type="button" class="botao fantasma" data-h="som">Com trilha</button>
      <button type="button" class="botao" data-h="baixar">Baixar este</button>
      <button type="button" class="botao fantasma" data-h="fechar">Fechar</button>
    </div>
    <p class="h-dica">Setas para navegar, espaço para pausar, Esc para sair.</p>`;
  document.body.appendChild(caixa);
  const palco = caixa.querySelector<HTMLElement>('.h-palco')!;
  const barras = caixa.querySelector<HTMLElement>('.h-barras')!;
  const botao = (nome: string): HTMLButtonElement => caixa.querySelector<HTMLButtonElement>(`[data-h="${nome}"]`)!;
  const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let i = 0;
  let comSom = false;
  let pausado = false;
  let decorrido = 0;
  let ultimo = 0;
  let quadro = 0;
  let foco: Element | null = null;
  const duracao = (): number => (comSom ? (8 * 60000) / o.bpm() : 5200);

  function mostrar(novo: number): void {
    const cartoes = o.cartoes();
    i = Math.max(0, Math.min(cartoes.length - 1, novo));
    decorrido = 0;
    palco.innerHTML = `<div class="h-cartao${reduzir ? '' : ' entrar'}" role="img" aria-label="Cartão ${i + 1} de ${cartoes.length}: ${cartoes[i].titulo}">${cartoes[i].svg}</div>`;
    barras.innerHTML = cartoes.map((_, k) => `<span class="h-barra"><span style="width:${k < i ? 100 : 0}%"></span></span>`).join('');
  }

  function passo(agora: number): void {
    if (!ultimo) ultimo = agora;
    const dt = agora - ultimo;
    ultimo = agora;
    if (!pausado) {
      decorrido += dt;
      const cheio = barras.children[i]?.firstElementChild as HTMLElement | null;
      if (cheio) cheio.style.width = `${Math.min(100, (decorrido / duracao()) * 100)}%`;
      if (decorrido >= duracao()) {
        if (i < o.cartoes().length - 1) mostrar(i + 1);
        else pausar(true);
      }
    }
    quadro = requestAnimationFrame(passo);
  }

  function ligarSom(): void {
    o.tocador().tocar().catch((e: Error) => o.avisar(e.message));
  }

  function pausar(valor: boolean): void {
    pausado = valor;
    botao('pausar').textContent = pausado ? 'Continuar' : 'Pausar';
    if (comSom) {
      if (pausado) o.tocador().pausar();
      else ligarSom();
    }
  }

  function abrir(inicio: number, tocar: boolean): void {
    foco = document.activeElement;
    caixa.hidden = false;
    document.body.classList.add('travado');
    comSom = tocar;
    botao('som').textContent = comSom ? 'Sem som' : 'Com trilha';
    pausado = false;
    botao('pausar').textContent = 'Pausar';
    mostrar(inicio);
    ultimo = 0;
    cancelAnimationFrame(quadro);
    quadro = requestAnimationFrame(passo);
    if (comSom) ligarSom();
    botao('fechar').focus();
  }

  function fechar(): void {
    caixa.hidden = true;
    document.body.classList.remove('travado');
    cancelAnimationFrame(quadro);
    o.tocador().parar();
    if (foco instanceof HTMLElement) foco.focus();
  }

  caixa.querySelector('.h-ant')!.addEventListener('click', () => mostrar(i - 1));
  caixa.querySelector('.h-prox')!.addEventListener('click', () => { if (i < o.cartoes().length - 1) mostrar(i + 1); });
  botao('pausar').addEventListener('click', () => pausar(!pausado));
  botao('som').addEventListener('click', () => {
    comSom = !comSom;
    botao('som').textContent = comSom ? 'Sem som' : 'Com trilha';
    decorrido = 0;
    if (comSom) ligarSom();
    else o.tocador().parar();
  });
  botao('baixar').addEventListener('click', (e) => {
    const b = e.currentTarget as HTMLButtonElement;
    b.disabled = true;
    o.baixar(i).catch((er: Error) => o.avisar(er.message)).finally(() => { b.disabled = false; });
  });
  botao('fechar').addEventListener('click', fechar);
  caixa.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') fechar();
    else if (e.key === 'ArrowRight') { if (i < o.cartoes().length - 1) mostrar(i + 1); }
    else if (e.key === 'ArrowLeft') mostrar(i - 1);
    else if (e.key === ' ' && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); pausar(!pausado); }
    else if (e.key === 'Tab') {
      const focaveis = caixa.querySelectorAll<HTMLButtonElement>('button');
      const primeiro = focaveis[0];
      const fim = focaveis[focaveis.length - 1];
      if (e.shiftKey && document.activeElement === primeiro) { e.preventDefault(); fim.focus(); }
      else if (!e.shiftKey && document.activeElement === fim) { e.preventDefault(); primeiro.focus(); }
    }
  });
  return { abrir, fechar };
}
