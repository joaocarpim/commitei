import './estilo.css';
import { calcular } from './core/stats';
import { commitsLeves, semTextoPrivado } from './core/privacidade';
import { commitsDe, comandoBash, comandoPowerShell, emailsPorQuantidade, lerArquivoLocal, type ResultadoLocal } from './core/gitlocal';
import { commitsDeDemonstracao } from './core/demo';
import { renderCartoes } from './core/render';
import { renderVersus } from './core/versus';
import { renderTime, ordenarTime } from './core/time';
import { cartoesDoPerfil } from './core/extras';
import { conquistas } from './core/conquistas';
import { nivel, xpDe } from './core/nivel';
import { comporTrilha, type Composicao } from './core/musica';
import type { Cartao, Commit, Comunidade, Stats } from './core/tipos';
import { ClienteGithub, ErroGithub, usuarioValido, type Perfil, type Progresso } from './dados/github';
import { descobrirUsuario, gravarSessao, invalidar, invalidarAoSair, lerRetornoDoLogin, lerSessao, sair, type Sessao } from './dados/sessao';
import { Tocador, gerarWav } from './ui/som';
import { baixarBlob, fotoComoDataUrl, imagemDe, paraPng, svgParaImagem } from './ui/imagem';
import { criarHistoria, type ConteudoHistoria } from './ui/historia';
import { cenaPerfil, cenaTime, cenaVersus, type Cena } from './ui/final';
import { formatoDeVideo, gravarVideo } from './ui/video';

const hoje = new Date();
const ANO = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

document.querySelectorAll('[data-ano]').forEach((el) => { el.textContent = String(ANO); });

// ---------- Avisos ----------
let timerAviso = 0;
function avisar(texto: string): void {
  // Na tela cheia, o aviso entra na linha de dica, sem cobrir o cartão.
  const dica = document.querySelector<HTMLElement>('.historia:not([hidden]) .h-dica');
  if (dica) {
    dica.dataset.original ??= dica.textContent || '';
    dica.textContent = texto;
    dica.classList.add('ativo');
    clearTimeout(timerAviso);
    timerAviso = window.setTimeout(() => { dica.textContent = dica.dataset.original || ''; dica.classList.remove('ativo'); }, 4200);
    return;
  }
  const el = $('aviso');
  el.textContent = texto;
  clearTimeout(timerAviso);
  timerAviso = window.setTimeout(() => { el.textContent = ''; }, 4200);
}

// ---------- Exemplo ----------
// Servidor na Vercel: endereço configurado no build, ou o próprio domínio quando o site roda lá.
const API = (() => {
  const bruto = String(import.meta.env.VITE_API_URL || (location.hostname.endsWith('.vercel.app') ? location.origin : '')).replace(/\/$/, '');
  return /^https?:\/\/[\w.-]+(:\d+)?$/.test(bruto) ? bruto : '';
})();

const statsExemplo = calcular(commitsDeDemonstracao(ANO), { ano: ANO, nome: 'Ana', usuario: 'ana', fonte: 'demo', estrelas: 48 });
const cartoesExemplo = renderCartoes(statsExemplo);
// Calculados só quando alguém precisa, para a página abrir mais rápido no celular.
function preguicoso<T>(f: () => T): () => T { let v: T | undefined; return () => (v ??= f()); }
const cartoesExemploCompletos = preguicoso(() => cartoesDoPerfil(statsExemplo, { comunidade: { amostra: 1234, total: 82, dias: 77, sequencia: 91, madrugada: 64 } }));
const trilhaExemplo = comporTrilha(statsExemplo);

// Outros perfis inventados, para os exemplos de versus e de time.
function perfilDeExemplo(usuario: string, nome: string, semente: number, quantos: number, estrelas: number): Stats {
  const commits = commitsDeDemonstracao(ANO + semente).slice(0, quantos).map((c) => {
    const relogio = `${ANO}${c.relogio.slice(4)}`;
    return { ...c, hash: `${usuario}-${c.hash}`, relogio, data: relogio.slice(0, 10) };
  }).filter((c) => !Number.isNaN(Date.parse(c.data)));
  return calcular(commits, { ano: ANO, nome, usuario, fonte: 'demo', estrelas });
}
const exemplosTime = preguicoso(() => [statsExemplo, perfilDeExemplo('bia', 'Bia', 3, 420, 12), perfilDeExemplo('caio', 'Caio', 5, 260, 3), perfilDeExemplo('duda', 'Duda', 7, 520, 31)]);

// ---------- Fundo do herói: grade de contribuições acendendo ----------
(function gradeDeFundo(): void {
  const grade = document.querySelector<HTMLElement>('.grade-fundo');
  if (!grade) return;
  const caixa = grade.getBoundingClientRect();
  const colunas = Math.ceil(caixa.width / 19);
  grade.style.setProperty('--colunas', String(colunas));
  const total = colunas * Math.ceil(caixa.height / 19);
  const celulas: HTMLElement[] = [];
  for (let i = 0; i < total; i++) {
    const c = document.createElement('i');
    if (Math.random() < 0.28) c.className = `n${1 + Math.floor(Math.random() * 3)}`;
    grade.appendChild(c);
    celulas.push(c);
  }
  if (reduzir) return;
  window.setInterval(() => {
    for (let k = 0; k < Math.max(6, Math.round(total / 120)); k++) {
      const c = celulas[Math.floor(Math.random() * total)];
      const r = Math.random();
      c.className = r < 0.45 ? '' : r < 0.7 ? 'n1' : r < 0.88 ? 'n2' : r < 0.97 ? 'n3' : 'n4';
    }
  }, 140);
})();

// ---------- Baralho do herói ----------
(function baralho(): void {
  const cartas = [...document.querySelectorAll<HTMLElement>('.baralho .carta')];
  const ordem = [0, 4, 6, 12, 9, 2, 5, 7, 11, 1, 3, 8, 10].filter((i) => i < cartoesExemplo.length);
  let proximo = 0;
  const conteudo = (): string => cartoesExemplo[ordem[proximo++ % ordem.length]].svg;
  cartas.forEach((c, i) => { c.innerHTML = conteudo(); c.classList.add(`p${i}`); });
  if (reduzir) return;
  let fila = [...cartas];
  window.setInterval(() => {
    if (document.hidden) return;
    const frente = fila[0];
    frente.classList.remove('p0');
    frente.classList.add('saindo');
    fila = [...fila.slice(1), frente];
    fila.slice(0, 2).forEach((c, i) => { c.classList.remove('p1', 'p2'); c.classList.add(`p${i}`); });
    window.setTimeout(() => {
      frente.classList.remove('saindo');
      frente.innerHTML = conteudo();
      frente.classList.add('p2');
    }, 700);
  }, 2800);
})();

// ---------- Esteira de cartões ----------
(function esteira(): void {
  // 26 cartões em SVG pesam no celular: monta só quando a esteira chega perto da tela (e depois do primeiro desenho).
  const montar = (): void => {
    const metade = Math.ceil(cartoesExemplo.length / 2);
    const faixas: [string, Cartao[]][] = [['esteira-1', cartoesExemplo.slice(0, metade)], ['esteira-2', cartoesExemplo.slice(metade)]];
    for (const [id, lista] of faixas) {
      const html = lista.map((c) => `<div>${c.svg.replace('<svg ', '<svg aria-hidden="true" focusable="false" ')}</div>`).join('');
      $(id).innerHTML = html + html; // duplicado para o laço contínuo
    }
  };
  const alvo = $('esteira-1');
  if (!('IntersectionObserver' in window)) { montar(); return; }
  const o = new IntersectionObserver((itens) => { if (itens.some((i) => i.isIntersecting)) { o.disconnect(); montar(); } }, { rootMargin: '600px 0px' });
  o.observe(alvo);
})();

// ---------- Partitura do exemplo ----------
(function partitura(): void {
  const alvo = $('partitura');
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  let html = '';
  for (let m = 0; m < 12; m++) {
    const notas = trilhaExemplo.eventos.filter((e) => e.tipo === 'melodia' && e.t >= m * 4 && e.t < m * 4 + 4);
    const blocos = notas.map((n) => `<span class="nota${n.nota > 66 ? ' alta' : ''}" style="height:${10 + (n.nota % 12) * 2}px"></span>`).join('');
    html += `<div class="mes" data-mes="${m}">${blocos}<span class="acorde"></span><span class="rotulo">${meses[m]}</span></div>`;
  }
  alvo.innerHTML = html;
})();

// ---------- Música de fundo ----------
// O navegador só deixa tocar som depois de um clique ou tecla: a trilha começa na primeira interação.
const musica = new Tocador(trilhaExemplo);
let trilhaAtual = trilhaExemplo;
let somLigado = (() => { try { return localStorage.getItem('commitei:mudo') !== '1'; } catch { return true; } })();
let somPausado = false;
const botaoSom = $<HTMLButtonElement>('som');

function atualizarBotaoSom(): void {
  const tocando = somLigado && !somPausado && musica.tocando;
  botaoSom.setAttribute('aria-pressed', String(somLigado));
  botaoSom.classList.toggle('tocando', tocando);
  botaoSom.querySelector('.som-texto')!.textContent = somLigado ? (musica.tocando ? trilhaAtual.nome : 'Toque em qualquer lugar') : 'Som desligado';
  $('ouvir-exemplo').textContent = somLigado && musica.tocando ? 'Desligar a música' : 'Ligar a música';
}

function ligarSom(ligar: boolean): void {
  somLigado = ligar;
  try { localStorage.setItem('commitei:mudo', ligar ? '0' : '1'); } catch { /* sem armazenamento */ }
  if (ligar) musica.tocar().then(atualizarBotaoSom, (e: Error) => avisar(e.message));
  else musica.parar();
  atualizarBotaoSom();
}

function pausarSom(pausar: boolean): void {
  somPausado = pausar;
  if (!somLigado) return;
  if (pausar) musica.pausar();
  else void musica.tocar();
  atualizarBotaoSom();
}

function trocarTrilha(trilha: Composicao): void {
  trilhaAtual = trilha;
  const estava = musica.tocando;
  musica.trocar(trilha);
  if (estava && somLigado) void musica.tocar().then(atualizarBotaoSom);
  atualizarBotaoSom();
}

const primeiraInteracao = (e: Event): void => {
  if ((e.target as HTMLElement).closest?.('#som')) return;
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.removeEventListener(ev, primeiraInteracao, true));
  if (somLigado && !musica.tocando) ligarSom(true);
};
['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, primeiraInteracao, { capture: true, passive: true }));
botaoSom.addEventListener('click', () => ligarSom(!(somLigado && musica.tocando)));
$('ouvir-exemplo').addEventListener('click', () => ligarSom(!(somLigado && musica.tocando)));
atualizarBotaoSom();

// ---------- Análise em tela cheia ----------
interface Analise {
  tipo: 'perfil' | 'versus' | 'time';
  stats: Stats;
  rival: Stats | null;
  membros?: Stats[];
  cartoes: Cartao[];
  trilha: Composicao;
  cena: Cena;
  rotulo: string;
}

let atual: Analise | null = null;
let controle: AbortController | null = null;
let gravando: AbortController | null = null;
let timerEspera = 0;

const historia = criarHistoria({
  somLigado: () => somLigado,
  ligarSom,
  pausarSom,
  bpm: () => atual?.trilha.bpm ?? trilhaAtual.bpm,
  baixar: (i) => baixar(i),
  avisar,
  aoCancelar: () => { controle?.abort(); gravando?.abort(); },
  aoFechar: () => {
    gravando?.abort();
    $('rever').hidden = !atual;
    if (atual) $('rever').textContent = atual.tipo === 'versus' ? `▶ Rever o versus` : `▶ Rever ${atual.stats.usuario ? `@${atual.stats.usuario}` : 'o exemplo'}`;
  },
});

function nomeArquivo(i: number): string {
  const base = atual?.stats.usuario || 'exemplo';
  return `commitei-${base}-${String(i + 1).padStart(2, '0')}-${atual!.cartoes[i].id}.png`;
}

async function baixar(i: number): Promise<void> {
  if (!atual) return;
  baixarBlob(await paraPng(atual.cartoes[i].svg), nomeArquivo(i));
}

function botaoAcao(texto: string, classe: string, aoClicar: (b: HTMLButtonElement) => void | Promise<void>): HTMLButtonElement {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = classe;
  b.textContent = texto;
  b.addEventListener('click', () => { void aoClicar(b); });
  return b;
}

function linkDe(a: Analise): string {
  const u = a.stats.usuario;
  if (a.tipo === 'time' && a.membros) {
    const lista = a.membros.map((m) => m.usuario).join(',');
    return API ? `${API}/time/${lista}` : `${location.origin}${location.pathname}?time=${lista}`;
  }
  if (a.tipo === 'versus' && a.rival) return API ? `${API}/vs/${u}/${a.rival.usuario}` : `${location.origin}${location.pathname}?u=${u}&vs=${a.rival.usuario}`;
  return API ? `${API}/u/${u}` : `${location.origin}${location.pathname}?u=${u}`;
}

function textoParaPostar(a: Analise): string {
  const link = linkDe(a);
  if (a.tipo === 'versus' && a.rival) {
    const venc = a.stats.total >= a.rival.total ? a.stats : a.rival;
    return `Fiz o versus de ${a.stats.ano} no commitei: @${a.stats.usuario} contra @${a.rival.usuario}. Quem levou foi @${venc.usuario}.\n\nQuem é o próximo? Te desafio: compara o seu ano com o meu.\n${link}`;
  }
  if (a.tipo === 'time' && a.membros) {
    const ordem = [...a.membros].sort((x, y) => xpDe(y) - xpDe(x));
    return `O MVP do nosso time em ${a.stats.ano}: @${ordem[0].usuario}. Montamos o pódio no commitei.\n\nMonte o do seu time:\n${link}`;
  }
  const n = nivel(a.stats);
  return `Meu ${a.stats.ano} em commits: ${a.stats.total} commits, ${a.stats.dias} dias ativos e ${a.stats.sequencia.dias} dias seguidos. Sou ${a.stats.persona.titulo} e cheguei a ${n.titulo}.\n\nQuem topa comparar? Me desafia no versus:\n${link}`;
}

async function copiar(texto: string, aviso: string): Promise<void> {
  try { await navigator.clipboard.writeText(texto); avisar(aviso); }
  catch { avisar('Não consegui copiar. Selecione e copie manualmente.'); }
}

function montarFicha(s: Stats): HTMLElement {
  const n = nivel(s);
  const chave = `commitei:missoes:${(s.usuario || 'exemplo').toLowerCase()}:${s.ano}`;
  let feitas: string[] = [];
  try { feitas = JSON.parse(localStorage.getItem(chave) || '[]'); } catch { feitas = []; }
  const ficha = document.createElement('div');
  ficha.className = 'ficha';
  const selos = conquistas(s);
  const ganhas = selos.filter((c) => c.ganhou).length;
  ficha.innerHTML = `
    <div class="ficha-nivel">
      <span class="ficha-rotulo">Nível ${n.nivel} de 7</span>
      <strong class="ficha-titulo"></strong>
      <div class="ficha-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(n.progresso * 100)}"><span></span></div>
      <span class="ficha-xp"></span>
    </div>
    <div class="ficha-bloco">
      <p class="ficha-sub">${n.proximo ? 'Missões para subir de nível' : 'Você chegou ao topo. Missões de honra:'}</p>
      <ul class="missoes"></ul>
    </div>
    <div class="ficha-bloco">
      <p class="ficha-sub">Conquistas: ${ganhas} de ${selos.length}. Toque numa bloqueada para ver como destravar.</p>
      <div class="selos"></div>
      <p class="selo-dica" aria-live="polite"></p>
    </div>`;
  ficha.querySelector('.ficha-titulo')!.textContent = n.titulo;
  ficha.querySelector('.ficha-xp')!.textContent = n.teto ? `${n.xp.toLocaleString('pt-BR')} XP. Faltam ${(n.teto - n.xp).toLocaleString('pt-BR')} para ${n.proximo}.` : `${n.xp.toLocaleString('pt-BR')} XP. Nível máximo.`;
  requestAnimationFrame(() => { (ficha.querySelector('.ficha-barra span') as HTMLElement).style.width = `${Math.max(4, n.progresso * 100)}%`; });
  const lista = ficha.querySelector('.missoes')!;
  const missoes = n.missoes.length ? n.missoes : [{ id: 'mentor', texto: 'Ajudar alguém do time a subir de nível', xp: 0 }, { id: 'oss', texto: 'Contribuir com um projeto de código aberto', xp: 0 }];
  for (const m of missoes) {
    const li = document.createElement('li');
    const id = `missao-${m.id}`;
    li.innerHTML = `<input type="checkbox" id="${id}"><label for="${id}"></label><span class="missao-xp">${m.xp ? `+${m.xp} XP` : ''}</span>`;
    li.querySelector('label')!.textContent = m.texto;
    const caixa = li.querySelector('input')!;
    caixa.checked = feitas.includes(m.id);
    li.classList.toggle('feita', caixa.checked);
    caixa.addEventListener('change', () => {
      feitas = caixa.checked ? [...new Set([...feitas, m.id])] : feitas.filter((f) => f !== m.id);
      try { localStorage.setItem(chave, JSON.stringify(feitas)); } catch { /* sem armazenamento */ }
      li.classList.toggle('feita', caixa.checked);
      if (caixa.checked) avisar(feitas.length === missoes.length ? 'Todas as missões marcadas. Bora cumprir em ' + (s.ano + 1) + '!' : 'Missão marcada. Ela fica salva neste navegador.');
    });
    lista.appendChild(li);
  }
  const grade = ficha.querySelector('.selos')!;
  const dica = ficha.querySelector('.selo-dica')!;
  for (const c of selos) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `selo${c.ganhou ? ' ganho' : ''}`;
    b.style.setProperty('--cor', c.cor);
    b.setAttribute('aria-label', `${c.nome}: ${c.ganhou ? c.descricao : `bloqueada. ${c.dica}`}`);
    b.innerHTML = `<span class="selo-icone" aria-hidden="true">${c.ganhou ? '★' : '?'}</span><span class="selo-nome"></span>`;
    b.querySelector('.selo-nome')!.textContent = c.nome;
    b.addEventListener('click', () => {
      dica.textContent = c.ganhou ? `${c.nome}: ${c.descricao}.` : `Bloqueada. Para destravar: ${c.dica.charAt(0).toLowerCase()}${c.dica.slice(1)}.`;
      b.classList.remove('pulsar'); void b.offsetWidth; b.classList.add('pulsar');
    });
    grade.appendChild(b);
  }
  return ficha;
}

function montarAcoes(a: Analise): HTMLElement {
  const painel = document.createElement('div');
  painel.className = 'acoes-finais';
  const temFicha = a.tipo === 'perfil';
  const abas = document.createElement('div');
  abas.className = 'acoes-abas';
  abas.setAttribute('role', 'tablist');
  const corpoPostar = document.createElement('div');
  corpoPostar.className = 'acoes-corpo';
  const corpoFicha = temFicha ? montarFicha(a.stats) : null;
  if (corpoFicha) corpoFicha.hidden = true;
  const criarAba = (rotulo: string, alvo: HTMLElement, ativa: boolean): HTMLButtonElement => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', String(ativa));
    b.textContent = rotulo;
    b.addEventListener('click', () => {
      abas.querySelectorAll('button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
      corpoPostar.hidden = alvo !== corpoPostar;
      if (corpoFicha) corpoFicha.hidden = alvo !== corpoFicha;
    });
    return b;
  };
  abas.append(criarAba(a.tipo === 'versus' ? 'Postar e desafiar' : 'Postar', corpoPostar, true));
  if (corpoFicha) abas.append(criarAba('Minha ficha', corpoFicha, false));

  const linha = document.createElement('div');
  linha.className = 'acoes-linha';
  const nota = document.createElement('p');
  nota.className = 'acoes-nota';
  const sufixo = a.tipo === 'time' ? `time-${(a.membros || []).length}` : `${a.stats.usuario || 'exemplo'}${a.rival ? `-vs-${a.rival.usuario}` : ''}`;

  const video = botaoAcao('Baixar vídeo', 'botao', async (b) => {
    if (!formatoDeVideo()) { avisar('Seu navegador não grava vídeo. Tente no Chrome, no Edge ou no Firefox.'); return; }
    gravando?.abort();
    gravando = new AbortController();
    b.disabled = true;
    nota.textContent = 'Gravando em tempo real. Deixe esta aba aberta até terminar.';
    try {
      const imagens = await Promise.all(a.cartoes.map((c) => svgParaImagem(c.svg)));
      const v = await gravarVideo(imagens, a.cena, a.trilha, (p) => { b.textContent = `Gravando ${Math.round(p * 100)}%`; }, gravando.signal);
      baixarBlob(v.blob, `commitei-${sufixo}-${a.stats.ano}.${v.extensao}`);
      nota.textContent = v.extensao === 'webm' ? 'Vídeo em WebM. Se a rede social recusar, converta para MP4.' : 'Vídeo pronto, com a trilha.';
    } catch (e) {
      nota.textContent = (e as Error).name === 'AbortError' ? 'Gravação cancelada.' : (e as Error).message;
    } finally {
      b.disabled = false;
      b.textContent = 'Baixar vídeo';
    }
  });
  const cartoes = botaoAcao('Baixar cartões', 'botao fantasma', async (b) => {
    b.disabled = true;
    try {
      for (let i = 0; i < a.cartoes.length; i++) {
        b.textContent = `Baixando ${i + 1}/${a.cartoes.length}`;
        await baixar(i);
        await new Promise((r) => setTimeout(r, 300));
      }
    } catch (e) { avisar((e as Error).message); } finally { b.disabled = false; b.textContent = 'Baixar cartões'; }
  });
  const ehExemplo = a.stats.fonte !== 'github';
  const texto = botaoAcao(a.tipo === 'versus' ? 'Desafiar o próximo' : 'Copiar texto do post', 'botao fantasma', () => {
    if (ehExemplo) { avisar('Analise um perfil do GitHub para ter o seu texto.'); return; }
    void copiar(textoParaPostar(a), a.tipo === 'versus' ? 'Texto copiado. Cole no post e marque quem você quer desafiar.' : 'Texto copiado, com o link. É só colar no post.');
  });
  const link = botaoAcao('Copiar link', 'botao fantasma', () => {
    if (ehExemplo) { avisar('O exemplo não tem link. Analise um perfil do GitHub.'); return; }
    void copiar(linkDe(a), API ? 'Link copiado. A prévia mostra o seu resultado.' : 'Link copiado.');
  });
  const trilha = botaoAcao('Baixar trilha', 'botao fantasma', async (b) => {
    b.disabled = true;
    try { baixarBlob(await gerarWav(a.trilha), `commitei-${sufixo}-trilha.wav`); }
    catch (e) { avisar((e as Error).message); } finally { b.disabled = false; }
  });
  const denovo = botaoAcao('Ver de novo', 'botao fantasma', () => historia.abrir(conteudoDe(a)));
  linha.append(video, cartoes, texto, link, trilha);
  if (API && a.tipo === 'perfil' && !ehExemplo) {
    linha.append(botaoAcao('Selo para o README', 'botao fantasma', () => {
      const u = a.stats.usuario;
      void copiar(`[![Meu ${a.stats.ano} no commitei](${API}/selo/${u})](${API}/u/${u})`, 'Markdown copiado. Cole no README do seu perfil do GitHub.');
    }));
  }
  linha.append(denovo);
  corpoPostar.append(linha, nota);

  if (a.tipo === 'perfil') {
    const form = document.createElement('form');
    form.className = 'acoes-desafio';
    form.noValidate = true;
    form.innerHTML = `<label for="desafio-rival">Desafie alguém agora</label><div class="campo-usuario"><span class="arroba" aria-hidden="true">@</span><input id="desafio-rival" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="usuario-do-amigo"><button class="botao" type="submit">Comparar</button></div>`;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const b = usuarioValido((form.querySelector('input') as HTMLInputElement).value);
      if (!b) { nota.textContent = 'Digite o usuário do GitHub de quem você quer desafiar.'; return; }
      if (a.stats.usuario && b.toLowerCase() === a.stats.usuario.toLowerCase()) { nota.textContent = 'Escolha outra pessoa.'; return; }
      void analisarVersus(a.stats.usuario || 'ana', b, a.stats.fonte === 'demo' ? { stats: a.stats, perfil: { usuario: 'ana', nome: 'Ana', avatar: '', estrelas: 48 }, foto: null } : null);
    });
    corpoPostar.append(form);
  }
  painel.append(abas, corpoPostar);
  if (corpoFicha) painel.append(corpoFicha);
  return painel;
}

function conteudoDe(a: Analise): ConteudoHistoria {
  return { cartoes: a.cartoes, cena: a.cena, acoes: montarAcoes(a), rotulo: a.rotulo };
}

// Depois de uma análise com login: invalida o token, sai da conta e explica o motivo.
async function encerrarSessaoSegura(): Promise<void> {
  const token = sessao?.token;
  const modoUsado = sessao?.modo ?? 'app';
  usouLogin = false;
  if (!token) return;
  sessao = null;
  sair();
  memoriaPrivada.clear();
  mostrarSessao();
  let confirmado = false;
  const pub = paraPublicar;
  paraPublicar = null;
  $('aviso-convite').hidden = true;
  if (conviteAtivo && pub) {
    // O servidor confere quem é, guarda só os números no convite e invalida o token no mesmo passo.
    const r = await publicarNoConvite(conviteAtivo, token, pub);
    confirmado = r.revogado;
    $('aviso-convite').hidden = false;
    $('aviso-convite').textContent = r.ok ? 'Seus números entraram no convite. Nomes de repositórios privados e mensagens de commit não foram enviados.' : (r.erro || 'Não consegui colocar seus números no convite.');
    $('aviso-convite').classList.toggle('alerta', !r.ok);
  } else {
    confirmado = await invalidar(API, token);
  }
  const caixa = $('aviso-seguranca') as HTMLDialogElement;
  $('aviso-porque').textContent = modoUsado === 'amplo'
    ? 'Você entrou pelo acesso amplo, que permite ler e também alterar os repositórios a que você tem acesso, inclusive os da organização. O commitei só leu, e desfez essa autorização assim que terminou, para que ninguém consiga usar esta aba ou o navegador para mexer no código.'
    : 'O acesso que você deu é só de leitura e só nos repositórios que você escolheu. Mesmo assim, ele já cumpriu o papel: deixá-lo aberto depois da análise só daria a chance de alguém usar esta aba ou o navegador para ler o seu código.';
  $('aviso-invalidado').textContent = confirmado
    ? 'O GitHub confirmou: a autorização foi desfeita. Da próxima vez, você entra e autoriza de novo.'
    : 'Não consegui confirmar com o GitHub que a autorização foi desfeita. Por garantia, revogue o commitei no link abaixo.';
  $('aviso-invalidado').classList.toggle('alerta', !confirmado);
  await new Promise<void>((ok) => {
    caixa.addEventListener('close', () => ok(), { once: true });
    caixa.showModal();
    $('aviso-ok').focus();
  });
}

function apresentar(a: Analise): void {
  if (usouLogin) {
    void encerrarSessaoSegura().then(() => {
      if (conviteAtivo && a.tipo === 'perfil') { historia.fechar(); atual = a; void abrirPainelConvite(conviteAtivo, a); return; }
      apresentar(a);
    });
    return;
  }
  atual = a;
  trocarTrilha(a.trilha);
  $('rever').hidden = true;
  historia.abrir(conteudoDe(a));
}

// ---------- Busca no GitHub ----------
interface Carregado { stats: Stats; perfil: Perfil; foto: string | null; comunidade?: Comunidade | null }

function progressoDe(prefixo: string, base: number, faixa: number): (p: Progresso) => void {
  return (p) => {
    clearInterval(timerEspera);
    const pct = p.total ? base + (p.recebidos / p.total) * faixa : base;
    historia.carregando(prefixo, p.total ? `${p.recebidos.toLocaleString('pt-BR')} de ${p.total.toLocaleString('pt-BR')} commits` : '', pct);
  };
}

function contagemEspera(titulo: string): (ate: number) => void {
  return (ate) => {
    clearInterval(timerEspera);
    const atualizar = (): void => {
      const s = Math.max(0, Math.ceil((ate - Date.now()) / 1000));
      historia.carregando(titulo, `O GitHub pediu uma pausa entre as buscas. Continuo sozinho em ${s} s.`);
      if (s <= 0) clearInterval(timerEspera);
    };
    atualizar();
    timerEspera = window.setInterval(atualizar, 500);
  };
}

let sessao: Sessao | null = lerSessao();
let usouLogin = false; // a análise atual usou o token: ao terminar, sai da conta
const CACHE = 'commitei:v2:';
const ehMeu = (usuario: string): boolean => Boolean(sessao && sessao.usuario.toLowerCase() === usuario.toLowerCase());
const chaveCache = (usuario: string): string => `${CACHE}${usuario.toLowerCase()}:${ANO}`;
// Resultados com repositórios privados nunca vão para o armazenamento do navegador: ficam só na memória.
const memoriaPrivada = new Map<string, Carregado>();
// Números publicados em um convite (duelo ou squad com login), por usuário.
const publicados = new Map<string, Carregado>();
let conviteAtivo: string | null = null;
let paraPublicar: { stats: Stats; perfil: Perfil; commits: Commit[] } | null = null;
function lerCache(usuario: string): Carregado | null {
  if (ehMeu(usuario)) return memoriaPrivada.get(usuario.toLowerCase()) ?? null;
  try {
    try { Object.keys(sessionStorage).filter((k) => k.endsWith(':privado')).forEach((k) => sessionStorage.removeItem(k)); } catch { /* versões antigas */ }
    const bruto = sessionStorage.getItem(chaveCache(usuario));
    return bruto ? JSON.parse(bruto) : null;
  } catch { return null; }
}
function gravarCache(usuario: string, valor: Carregado): void {
  if (ehMeu(usuario)) { memoriaPrivada.set(usuario.toLowerCase(), valor); return; }
  try { sessionStorage.setItem(chaveCache(usuario), JSON.stringify(valor)); }
  catch { /* sem espaço: segue sem cache */ }
}

async function buscarNoServidor(usuario: string, sinal: AbortSignal, base: number): Promise<Carregado | null> {
  if (!API) return null;
  historia.carregando(`Buscando @${usuario}`, 'No servidor do commitei, com cache compartilhado', base + 6);
  try {
    const r = await fetch(`${API}/api/perfil?u=${encodeURIComponent(usuario)}&ano=${ANO}`, { signal: sinal });
    if (r.status === 404) {
      const corpo = await r.json().catch(() => ({}));
      throw new ErroGithub(corpo.erro || `Não achei o perfil @${usuario} no GitHub.`, 'nao-encontrado');
    }
    if (!r.ok) return null;
    return (await r.json()) as Carregado;
  } catch (e) {
    if (e instanceof ErroGithub || (e as Error).name === 'AbortError') throw e;
    return null; // servidor fora do ar: busca direto no GitHub
  }
}

async function buscar(usuario: string, sinal: AbortSignal, base = 0, faixa = 90): Promise<Carregado> {
  const doConvite = publicados.get(usuario.toLowerCase());
  if (doConvite) {
    if (!doConvite.foto) doConvite.foto = await fotoComoDataUrl(`https://avatars.githubusercontent.com/${doConvite.perfil.usuario}?s=320`, sinal);
    return doConvite;
  }
  const cache = lerCache(usuario);
  if (cache) return cache;
  // Logado, a busca vai direto ao GitHub com a permissão da pessoa (o servidor só conhece dados públicos).
  const doServidor = sessao ? null : await buscarNoServidor(usuario, sinal, base);
  if (doServidor) {
    gravarCache(usuario, doServidor);
    return doServidor;
  }
  const titulo = `Lendo os commits de @${usuario}`;
  historia.carregando(`Procurando @${usuario}`, '', base + 2);
  const meu = ehMeu(usuario);
  if (sessao) usouLogin = true;
  const cliente = new ClienteGithub(undefined, contagemEspera(titulo), undefined, sessao?.token ?? null);
  const { perfil, repos } = await cliente.perfil(usuario, sinal, meu);
  const foto = fotoComoDataUrl(`${perfil.avatar}${perfil.avatar.includes('?') ? '&' : '?'}s=320`, sinal);
  const commits = await cliente.commits(perfil.usuario, ANO, progressoDe(titulo, base + 4, faixa - 8), sinal, meu);
  if (commits.length) {
    historia.carregando(titulo, 'Descobrindo as linguagens', base + faixa - 3);
    await cliente.linguagens(commits, repos, sinal);
  }
  const opcoes = { ano: ANO, nome: perfil.nome.split(/\s+/)[0], usuario: perfil.usuario, fonte: 'github' as const, estrelas: perfil.estrelas };
  // O texto de commits privados nunca entra em cartão nenhum: eles contam só nos números
  // (total, horários, dias, sequência, linguagens). Assim um vídeo postado não leva mensagem da empresa.
  const visiveis = semTextoPrivado(commits);
  const stats = calcular(visiveis, opcoes);
  if (meu && conviteAtivo) paraPublicar = { stats: { ...stats, desesperadas: [], palavras: [] }, perfil, commits: visiveis };
  const valor: Carregado = { stats, perfil, foto: await foto };
  gravarCache(usuario, valor);
  return valor;
}

function atualizarEndereco(usuario: string | null, rival: string | null): void {
  const url = new URL(window.location.href);
  url.search = '';
  if (usuario) url.searchParams.set('u', usuario);
  if (rival) url.searchParams.set('vs', rival);
  history.replaceState(null, '', url);
}

function falhou(e: unknown, campo: string): void {
  clearInterval(timerEspera);
  if ((e as Error).name === 'AbortError') return;
  if (e instanceof ErroGithub && e.tipo === 'sessao') { sair(); sessao = null; mostrarSessao(); }
  if (usouLogin && sessao) { const t = sessao.token; usouLogin = false; sessao = null; sair(); mostrarSessao(); void invalidar(API, t); }
  historia.fechar();
  $(campo).textContent = e instanceof ErroGithub ? e.message : 'Algo deu errado ao falar com o GitHub. Tente de novo.';
  $(campo).scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'center' });
}

// ---------- Login com o GitHub (opcional) ----------
function mostrarSessao(): void {
  const entrar = $('entrar');
  const quadro = $('sessao');
  entrar.hidden = Boolean(sessao) || !API;
  quadro.hidden = !sessao;
  if (sessao) {
    $('sessao-nome').textContent = `@${sessao.usuario}`;
    const campo = document.getElementById('usuario') as HTMLInputElement;
    if (!campo.value) campo.value = sessao.usuario;
  }
}

// Antes de mandar para o GitHub, explica o que o login pede e como o commitei protege, e pede confirmação.
function pedirAcessoAmplo(): void {
  const caixa = $('aviso-amplo') as HTMLDialogElement;
  const ok = $('aa-entendi') as HTMLInputElement;
  ok.checked = false;
  ($('aa-ir') as HTMLButtonElement).disabled = true;
  caixa.showModal();
  ok.focus();
}


async function iniciarSessao(): Promise<void> {
  invalidarAoSair(API);
  const retorno = lerRetornoDoLogin();
  if (retorno?.convite) conviteAtivo = retorno.convite;
  if (retorno?.erro) {
    $('erro-perfil').textContent = retorno.erro === 'negado' ? 'Você cancelou o login. Dá para usar o commitei sem entrar.' : 'Não consegui concluir o login. Tente de novo.';
  } else if (retorno?.token) {
    const usuario = await descobrirUsuario(retorno.token);
    if (usuario) {
      sessao = { token: retorno.token, usuario, modo: retorno.modo };
      gravarSessao(sessao);
      // A análise começa na hora: o token vive só o tempo dela.
      mostrarSessao();
      void analisarPerfil(usuario);
    } else {
      $('erro-perfil').textContent = 'O GitHub não confirmou o login. Tente de novo.';
      void invalidar(API, retorno.token);
    }
  }
  if (retorno?.erro && conviteAtivo) void abrirPainelConvite(conviteAtivo, null);
  mostrarSessao();
  // Entrar sempre passa pelo aviso: o GitHub vai pedir leitura e escrita, e o commitei explica antes.
  $('entrar').addEventListener('click', pedirAcessoAmplo);
  $('sair').addEventListener('click', () => { const t = sessao?.token; sair(); sessao = null; mostrarSessao(); if (t) void invalidar(API, t); });
  $('aviso-ok').addEventListener('click', () => ($('aviso-seguranca') as HTMLDialogElement).close());
  $('aa-entendi').addEventListener('change', () => { ($('aa-ir') as HTMLButtonElement).disabled = !($('aa-entendi') as HTMLInputElement).checked; });
  $('aa-voltar').addEventListener('click', () => ($('aviso-amplo') as HTMLDialogElement).close());
  $('aa-ir').addEventListener('click', () => {
    const codigo = conviteAtivo || ($('painel-convite') as HTMLDialogElement).dataset.codigo || '';
    window.location.href = `${API}/api/login?modo=amplo${/^[a-z0-9]{10}$/.test(codigo) ? `&convite=${codigo}` : ''}`;
  });
  ligarConvites();
  const pedido = new URLSearchParams(window.location.search).get('convite');
  if (!retorno && pedido && /^[a-z0-9]{10}$/.test(pedido)) void abrirPainelConvite(pedido, null);
}

// ---------- Convites: duelo e squad com login ----------
interface Membro { stats: Stats; perfil: Perfil; commits?: Commit[]; ate?: string; verificado?: boolean }
interface Convite { codigo: string; tipo: 'versus' | 'time'; membros: Membro[] }
let membrosDoConvite: Membro[] = [];
let mesmaData = true;
const diaMes = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

// Comparar até a mesma data: corta todo mundo no dia do login mais antigo e recalcula a partir dos commits.
function prepararPublicados(): string | null {
  publicados.clear();
  const datas = membrosDoConvite.map((m) => m.ate).filter((d): d is string => Boolean(d));
  const corte = mesmaData && datas.length === membrosDoConvite.length && datas.length > 1 ? datas.sort()[0] : null;
  for (const m of membrosDoConvite) {
    let stats = m.stats;
    if (corte && m.commits?.length && m.ate !== corte) {
      stats = calcular(m.commits.filter((c) => c.data <= corte), { ano: ANO, nome: m.stats.nome, usuario: m.stats.usuario, fonte: 'github', estrelas: m.stats.estrelas });
      stats = { ...stats, desesperadas: [], palavras: [] };
    }
    publicados.set(m.perfil.usuario.toLowerCase(), { stats, perfil: m.perfil, foto: null });
  }
  return corte;
}

// Chave de dono do convite: não é credencial do GitHub, só permite remover gente e fechar o convite.
const CHAVES = 'commitei:convites';
function chaveDoDono(codigo: string): string | null {
  try { return (JSON.parse(localStorage.getItem(CHAVES) || '{}') as Record<string, string>)[codigo] ?? null; } catch { return null; }
}
function guardarChave(codigo: string, chave: string | null): void {
  try {
    const todas = JSON.parse(localStorage.getItem(CHAVES) || '{}') as Record<string, string>;
    if (chave) todas[codigo] = chave; else delete todas[codigo];
    localStorage.setItem(CHAVES, JSON.stringify(todas));
  } catch { /* sem armazenamento: o convite funciona, só não dá para gerenciar depois */ }
}
async function gerenciar(codigo: string, acao: 'remover' | 'fechar', usuario?: string): Promise<void> {
  const r = await fetch(`${API}/api/convite`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ acao, c: codigo, chave: chaveDoDono(codigo), usuario }) });
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(corpo.erro || 'Não consegui fazer isso agora.');
}

// Apaga tudo o que o commitei deixou neste navegador, menos a preferência de som:
// resultados guardados, chaves de convites, sessão e dados em memória.
function limparTudoLocal(): void {
  try { Object.keys(sessionStorage).filter((k) => k.startsWith('commitei:')).forEach((k) => sessionStorage.removeItem(k)); } catch { /* sem armazenamento */ }
  try { Object.keys(localStorage).filter((k) => k.startsWith('commitei:') && k !== 'commitei:mudo').forEach((k) => localStorage.removeItem(k)); } catch { /* sem armazenamento */ }
  memoriaPrivada.clear();
  publicados.clear();
  membrosDoConvite = [];
  conviteAtivo = null;
  paraPublicar = null;
  if (sessao) { const t = sessao.token; sessao = null; sair(); void invalidar(API, t); }
  mostrarSessao();
}

const linkDoConvite = (codigo: string): string => `${window.location.origin}${window.location.pathname}?convite=${codigo}`;

async function publicarNoConvite(c: string, token: string, pub: { stats: Stats; perfil: Perfil; commits: Commit[] }): Promise<{ ok: boolean; revogado: boolean; erro?: string }> {
  try {
    const r = await fetch(`${API}/api/publicar`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ c, token, stats: pub.stats, perfil: pub.perfil, commits: commitsLeves(pub.commits) }) });
    const corpo = await r.json().catch(() => ({}));
    return { ok: Boolean(corpo.ok), revogado: Boolean(corpo.revogado), erro: corpo.erro };
  } catch {
    return { ok: false, revogado: await invalidar(API, token), erro: 'Não consegui falar com o servidor do commitei.' };
  }
}

async function lerConvite(codigo: string): Promise<Convite> {
  const r = await fetch(`${API}/api/convite?c=${codigo}`);
  const corpo = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(corpo.erro || 'Não consegui abrir esse convite.');
  return corpo as Convite;
}

async function abrirPainelConvite(codigo: string, meu: Analise | null): Promise<void> {
  const caixa = $('painel-convite') as HTMLDialogElement;
  const lista = $('pc-membros');
  $('pc-erro').textContent = '';
  $('pc-ok').hidden = true;
  lista.innerHTML = '<li class="pc-vazio">Carregando…</li>';
  ($('pc-meu') as HTMLButtonElement).hidden = !meu;
  ['pc-ver', 'pc-copiar'].forEach((id) => { ($(id) as HTMLButtonElement).hidden = false; });
  caixa.dataset.codigo = codigo;
  if (!caixa.open) caixa.showModal();
  const url = new URL(window.location.href);
  url.search = `?convite=${codigo}`;
  history.replaceState(null, '', url);
  if (!API) { $('pc-erro').textContent = 'Este site ainda não está ligado ao servidor do commitei.'; return; }
  try {
    const c = await lerConvite(codigo);
    const duelo = c.tipo === 'versus';
    caixa.dataset.tipo = c.tipo;
    $('pc-titulo').textContent = duelo ? 'Duelo' : 'Squad';
    $('pc-texto').textContent = duelo
      ? 'Duas pessoas entram, cada uma no próprio navegador, com o GitHub ou com o arquivo do computador, e o duelo usa os commits públicos e privados das duas.'
      : 'Até cinco pessoas entram, cada uma no próprio navegador, com o GitHub ou com o arquivo do computador, e o pódio usa os commits públicos e privados de todo mundo.';
    membrosDoConvite = c.membros;
    prepararPublicados();
    const limite = duelo ? 2 : 5;
    const souDono = Boolean(chaveDoDono(codigo));
    ($('pc-fechar-convite') as HTMLButtonElement).hidden = !souDono;
    lista.innerHTML = c.membros.length
      ? c.membros.map((m) => {
          const u = m.perfil.usuario.replace(/[^\w-]/g, '');
          const remover = souDono ? `<button type="button" class="pc-remover" data-remover="${u}" aria-label="Remover @${u} do convite">Remover</button>` : '';
          const ate = m.ate ? ` · dados até ${diaMes(m.ate)}` : '';
          const origem = m.verificado === false ? '<em class="pc-origem">do computador, não verificado</em>' : '';
          return `<li><img src="https://avatars.githubusercontent.com/${u}?s=80" alt="" width="40" height="40"><span><b>@${u}</b><small>${m.stats.total.toLocaleString('pt-BR')} commits${ate}</small>${origem}</span>${remover}</li>`;
        }).join('')
      : '<li class="pc-vazio">Ninguém entrou ainda. Mande o link para o seu squad.</li>';
    lista.querySelectorAll('img').forEach((img) => img.addEventListener('error', () => { img.style.visibility = 'hidden'; }, { once: true }));
    $('pc-vagas').textContent = `${c.membros.length} de ${limite} ${duelo ? 'no duelo' : 'no squad'}`;
    const ver = $('pc-ver') as HTMLButtonElement;
    ver.textContent = duelo ? 'Ver o duelo' : 'Montar o pódio';
    ver.disabled = c.membros.length < 2;
    const entrar = $('pc-entrar') as HTMLButtonElement;
    entrar.hidden = Boolean(meu);
    entrar.className = c.membros.length >= limite ? 'botao-login' : 'botao grande';
    entrar.textContent = c.membros.length >= limite ? 'Já está aqui? Entre para atualizar seus números' : 'Entrar com o GitHub e participar';
    // Datas diferentes: escolher entre a mesma data para todos ou a data mais recente de cada um.
    const datas = [...new Set(c.membros.map((m) => m.ate).filter(Boolean))].sort() as string[];
    const escolha = $('pc-datas');
    escolha.hidden = datas.length < 2;
    if (datas.length > 1) {
      $('pc-data-igual').textContent = `Todos até ${diaMes(datas[0])}, a data de quem entrou primeiro (mais justo)`;
      ($('pc-modo-igual') as HTMLInputElement).checked = mesmaData;
      ($('pc-modo-recente') as HTMLInputElement).checked = !mesmaData;
    }
    $('pc-dica-atualizar').hidden = datas.length < 2;
  } catch (e) {
    lista.innerHTML = '';
    $('pc-erro').textContent = (e as Error).message;
  }
}

function ligarConvites(): void {
  const caixa = $('painel-convite') as HTMLDialogElement;
  document.querySelectorAll<HTMLElement>('.convite-caixa').forEach((el) => { el.hidden = !API; });
  document.querySelectorAll<HTMLButtonElement>('[data-convite]').forEach((botao) => {
    botao.addEventListener('click', async () => {
      const alvo = botao.closest('.convite-caixa')!;
      const erro = alvo.querySelector<HTMLElement>('.erro-campo')!;
      erro.textContent = '';
      botao.disabled = true;
      try {
        const r = await fetch(`${API}/api/convite`, { method: 'POST', headers: { 'content-type': 'text/plain' }, body: botao.dataset.convite });
        const corpo = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(corpo.erro || 'Não consegui criar o convite.');
        const campo = alvo.querySelector<HTMLInputElement>('input')!;
        campo.value = linkDoConvite(corpo.codigo);
        if (corpo.chave) guardarChave(corpo.codigo, corpo.chave);
        alvo.querySelector<HTMLElement>('.convite-link')!.hidden = false;
        alvo.querySelector<HTMLElement>('.convite-link')!.dataset.codigo = corpo.codigo;
      } catch (e) {
        erro.textContent = (e as Error).message;
      } finally {
        botao.disabled = false;
      }
    });
  });
  document.querySelectorAll<HTMLButtonElement>('[data-copiar-convite]').forEach((b) => b.addEventListener('click', () => {
    const campo = b.closest('.convite-link')!.querySelector<HTMLInputElement>('input')!;
    void copiar(campo.value, 'Link do convite copiado.');
  }));
  document.querySelectorAll<HTMLButtonElement>('[data-abrir-convite]').forEach((b) => b.addEventListener('click', () => {
    const codigo = b.closest<HTMLElement>('.convite-link')!.dataset.codigo;
    if (codigo) void abrirPainelConvite(codigo, null);
  }));
  $('pc-entrar').addEventListener('click', pedirAcessoAmplo);
  $('pc-copiar').addEventListener('click', () => { if (caixa.dataset.codigo) void copiar(linkDoConvite(caixa.dataset.codigo), 'Link do convite copiado.'); });
  $('pc-fechar').addEventListener('click', () => caixa.close());
  $('pc-datas').addEventListener('change', () => { mesmaData = ($('pc-modo-igual') as HTMLInputElement).checked; });
  $('pc-membros').addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-remover]');
    const codigo = caixa.dataset.codigo;
    if (!b || !codigo) return;
    b.disabled = true;
    try { await gerenciar(codigo, 'remover', b.dataset.remover); await abrirPainelConvite(codigo, null); }
    catch (err) { $('pc-erro').textContent = (err as Error).message; b.disabled = false; }
  });
  $('pc-fechar-convite').addEventListener('click', async () => {
    const codigo = caixa.dataset.codigo;
    const b = $('pc-fechar-convite') as HTMLButtonElement;
    if (!codigo) return;
    if (b.dataset.confirmar !== '1') { b.dataset.confirmar = '1'; b.textContent = 'Toque de novo para apagar o convite, os números e sair de tudo'; return; }
    b.disabled = true;
    try {
      await gerenciar(codigo, 'fechar');
      limparTudoLocal();
      if (atual && atual.tipo !== 'perfil') atual = null;
      $('pc-titulo').textContent = 'Convite apagado';
      $('pc-texto').textContent = 'Você saiu de tudo.';
      ($('pc-datas') as HTMLElement).hidden = true;
      $('pc-dica-atualizar').hidden = true;
      $('pc-membros').innerHTML = '<li class="pc-vazio pc-limpo">Os números de todo mundo foram apagados no servidor, o link não funciona mais e nada do commitei ficou neste navegador. O GitHub também já esqueceu a autorização: para usar os repositórios privados de novo, você entra e autoriza outra vez.</li>';
      ['pc-entrar', 'pc-ver', 'pc-copiar', 'pc-fechar-convite'].forEach((id) => { ($(id) as HTMLButtonElement).hidden = true; });
      $('pc-vagas').textContent = '';
      history.replaceState(null, '', window.location.pathname);
    } catch (err) { $('pc-erro').textContent = (err as Error).message; }
    finally { b.disabled = false; b.dataset.confirmar = ''; b.textContent = 'Fechar o convite'; }
  });
  $('pc-meu').addEventListener('click', () => { if (atual) { caixa.close(); trocarTrilha(atual.trilha); historia.abrir(conteudoDe(atual)); } });
  $('pc-ver').addEventListener('click', () => {
    const corte = prepararPublicados();
    if (corte) avisar(`Comparando todo mundo até ${diaMes(corte)}.`);
    const nomes = [...publicados.values()].map((c) => c.perfil.usuario);
    caixa.close();
    if (caixa.dataset.tipo === 'versus') void analisarVersus(nomes[0], nomes[1]);
    else void analisarTime(nomes);
  });
}
void iniciarSessao();

// ---------- Modo local: arquivo gerado no computador da pessoa ----------
(function modoLocal(): void {
  const caixa = $('modo-local') as HTMLDialogElement;
  const cmd = $('ml-cmd');
  const ir = $('ml-ir') as HTMLButtonElement;
  const erro = $('ml-erro');
  let sistema: 'bash' | 'ps' = /win/i.test(navigator.platform) ? 'ps' : 'bash';
  let lido: ResultadoLocal | null = null;
  let paraConvite: string | null = null;

  const mostrarComando = (): void => {
    cmd.textContent = sistema === 'bash' ? comandoBash(ANO) : comandoPowerShell(ANO);
    $('ml-nome').textContent = `commitei-${ANO}.txt`;
    $('ml-aba-bash').setAttribute('aria-selected', String(sistema === 'bash'));
    $('ml-aba-ps').setAttribute('aria-selected', String(sistema === 'ps'));
  };
  const escolhidos = (): string[] => [...caixa.querySelectorAll<HTMLInputElement>('#ml-emails input:checked')].map((i) => i.value);
  const atualizarBotao = (): void => {
    ir.disabled = !lido || !escolhidos().length || (Boolean(paraConvite) && !usuarioValido(($('ml-usuario') as HTMLInputElement).value));
  };

  function abrir(convite: string | null): void {
    paraConvite = convite;
    ir.textContent = convite ? 'Entrar no convite' : 'Ver o meu ano';
    ($('ml-usuario') as HTMLInputElement).placeholder = convite ? 'seu-usuario (obrigatório no convite)' : 'seu-usuario';
    erro.textContent = '';
    mostrarComando();
    atualizarBotao();
    ($('painel-convite') as HTMLDialogElement).close();
    caixa.showModal();
  }

  async function ler(arquivo: File): Promise<void> {
    erro.textContent = '';
    if (arquivo.size > 60 * 1024 * 1024) { erro.textContent = 'Esse arquivo é grande demais. Rode o comando numa pasta menor.'; return; }
    lido = lerArquivoLocal(await arquivo.text(), ANO);
    const emails = emailsPorQuantidade(lido);
    if (!emails.length) {
      lido = null;
      $('ml-resultado').hidden = true;
      erro.textContent = `Não achei commits de ${ANO} nesse arquivo. Confira se rodou o comando na pasta onde ficam os repositórios.`;
      atualizarBotao();
      return;
    }
    const total = emails.reduce((a, e) => a + e.commits, 0);
    $('ml-resumo').textContent = `${total.toLocaleString('pt-BR')} commits de ${ANO} em ${lido.repositorios} ${lido.repositorios === 1 ? 'repositório' : 'repositórios'}.`;
    // Já marca o e-mail com mais commits e os que aparecem bastante (costuma ser a mesma pessoa).
    $('ml-emails').innerHTML = emails.slice(0, 30).map((e, i) => {
      const id = `ml-e-${i}`;
      const marcado = i === 0 || e.commits >= emails[0].commits * 0.25;
      return `<label for="${id}"><input type="checkbox" id="${id}" value="${e.email.replace(/"/g, '')}"${marcado ? ' checked' : ''}> <span>${e.email.replace(/[<>&]/g, '') || '(sem e-mail)'} <small>${e.commits.toLocaleString('pt-BR')} commits</small></span></label>`;
    }).join('');
    $('ml-resultado').hidden = false;
    atualizarBotao();
  }

  document.querySelectorAll<HTMLElement>('[data-modo-local]').forEach((b) => b.addEventListener('click', () => {
    const painel = $('painel-convite') as HTMLDialogElement;
    abrir(b.id === 'pc-local' ? painel.dataset.codigo || null : null);
  }));
  $('ml-aba-bash').addEventListener('click', () => { sistema = 'bash'; mostrarComando(); });
  $('ml-aba-ps').addEventListener('click', () => { sistema = 'ps'; mostrarComando(); });
  $('ml-copiar').addEventListener('click', () => void copiar(cmd.textContent || '', 'Comando copiado. Cole no terminal.'));
  $('ml-fechar').addEventListener('click', () => caixa.close());
  $('ml-emails').addEventListener('change', atualizarBotao);
  $('ml-usuario').addEventListener('input', atualizarBotao);
  const input = $('ml-input') as HTMLInputElement;
  input.addEventListener('change', () => { if (input.files?.[0]) void ler(input.files[0]); });
  const solta = $('ml-solta');
  solta.addEventListener('dragover', (e) => { e.preventDefault(); solta.classList.add('em-cima'); });
  solta.addEventListener('dragleave', () => solta.classList.remove('em-cima'));
  solta.addEventListener('drop', (e) => { e.preventDefault(); solta.classList.remove('em-cima'); const f = e.dataTransfer?.files[0]; if (f) void ler(f); });

  ir.addEventListener('click', async () => {
    if (!lido) return;
    const commits = commitsDe(lido, escolhidos());
    const usuario = usuarioValido(($('ml-usuario') as HTMLInputElement).value);
    const stats = calcular(commits, { ano: ANO, nome: usuario || '', usuario: usuario || '', fonte: 'log', estrelas: null });
    if (!stats.total) { erro.textContent = 'Nenhum commit desses e-mails em ' + ANO + '.'; return; }

    if (paraConvite) {
      ir.disabled = true;
      try {
        const r = await fetch(`${API}/api/publicar`, {
          method: 'POST', headers: { 'content-type': 'text/plain' },
          body: JSON.stringify({ c: paraConvite, local: true, apelido: usuario, stats: { ...stats, desesperadas: [], palavras: [] }, perfil: { usuario, nome: usuario }, commits: commitsLeves(commits) }),
        });
        const corpo = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(corpo.erro || 'Não consegui colocar seus números no convite.');
        caixa.close();
        lido = null;
        $('ml-resultado').hidden = true;
        input.value = '';
        await abrirPainelConvite(paraConvite, null);
        $('pc-ok').textContent = 'Seus números entraram no convite. Nada do arquivo além deles saiu do seu computador.';
        $('pc-ok').hidden = false;
      } catch (e) {
        erro.textContent = (e as Error).message;
      } finally { atualizarBotao(); }
      return;
    }

    caixa.close();
    historia.carregando('Montando o seu ano');
    const foto = usuario ? await fotoComoDataUrl(`https://avatars.githubusercontent.com/${usuario}?s=320`) : null;
    const trilha = comporTrilha(stats);
    const cena = cenaPerfil(stats, await imagemDe(foto), trilha);
    apresentar({ tipo: 'perfil', stats, rival: null, cartoes: cartoesDoPerfil(stats, { comunidade: null }), trilha, cena, rotulo: 'resumo do seu computador' });
  });
})();

async function analisarPerfil(usuario: string): Promise<void> {
  controle?.abort();
  controle = new AbortController();
  $('erro-perfil').textContent = '';
  historia.carregando(`Procurando @${usuario}`);
  try {
    const eu = await buscar(usuario, controle.signal);
    if (!eu.stats.total) throw new ErroGithub(`Não achei commits públicos de @${eu.perfil.usuario} em ${ANO}.`, 'nao-encontrado');
    historia.carregando('Montando os seus cartões', '', 98);
    const trilha = comporTrilha(eu.stats);
    const cena = cenaPerfil(eu.stats, await imagemDe(eu.foto), trilha);
    clearInterval(timerEspera);
    atualizarEndereco(eu.perfil.usuario, null);
    apresentar({ tipo: 'perfil', stats: eu.stats, rival: null, cartoes: cartoesDoPerfil(eu.stats, { comunidade: eu.comunidade ?? null }), trilha, cena, rotulo: `resumo de @${eu.perfil.usuario}` });
    surpresas(eu.perfil.usuario);
  } catch (e) {
    falhou(e, 'erro-perfil');
  }
}

async function analisarVersus(a: string, b: string, jaTenho: Carregado | null = null): Promise<void> {
  controle?.abort();
  controle = new AbortController();
  $('erro-versus').textContent = '';
  historia.carregando(`Preparando @${a} vs @${b}`);
  try {
    const ladoA = jaTenho ?? (await buscar(a, controle.signal, 0, 48));
    const ladoB = await buscar(b, controle.signal, 50, 48);
    if (!ladoA.stats.total && !ladoB.stats.total) throw new ErroGithub(`Nenhum dos dois perfis tem commits públicos em ${ANO}.`, 'nao-encontrado');
    historia.carregando('Montando o versus', '', 98);
    const [imgA, imgB] = await Promise.all([imagemDe(ladoA.foto), imagemDe(ladoB.foto)]);
    const cartoes = renderVersus({ stats: ladoA.stats, avatar: ladoA.foto }, { stats: ladoB.stats, avatar: ladoB.foto });
    clearInterval(timerEspera);
    if (ladoA.stats.fonte === 'github') atualizarEndereco(ladoA.perfil.usuario, ladoB.perfil.usuario);
    apresentar({
      tipo: 'versus', stats: ladoA.stats, rival: ladoB.stats, cartoes, trilha: comporTrilha(ladoA.stats.total >= ladoB.stats.total ? ladoA.stats : ladoB.stats),
      cena: cenaVersus(ladoA.stats, ladoB.stats, imgA, imgB), rotulo: `@${ladoA.perfil.usuario} contra @${ladoB.perfil.usuario}`,
    });
    surpresas(ladoA.perfil.usuario, ladoB.perfil.usuario);
  } catch (e) {
    falhou(e, 'erro-versus');
  }
}

async function analisarTime(usuarios: string[]): Promise<void> {
  controle?.abort();
  controle = new AbortController();
  $('erro-time').textContent = '';
  historia.carregando(`Montando o pódio de ${usuarios.length} perfis`);
  try {
    const carregados: Carregado[] = [];
    const faixa = 96 / usuarios.length;
    for (const [i, u] of usuarios.entries()) carregados.push(await buscar(u, controle.signal, i * faixa, faixa - 2));
    const comCommits = carregados.filter((c) => c.stats.total);
    if (comCommits.length < 2) throw new ErroGithub(`Preciso de pelo menos dois perfis com commits públicos em ${ANO}.`, 'nao-encontrado');
    historia.carregando('Montando o pódio', '', 98);
    const lados = comCommits.map((c) => ({ stats: c.stats, avatar: c.foto }));
    const ordem = ordenarTime(lados);
    const imagens = await Promise.all(ordem.map((l) => imagemDe(l.avatar)));
    const cena = cenaTime(ordem.map((l, i) => ({ stats: l.stats, img: imagens[i], xp: xpDe(l.stats) })));
    clearInterval(timerEspera);
    const url = new URL(window.location.href);
    url.search = '';
    url.searchParams.set('time', comCommits.map((c) => c.perfil.usuario).join(','));
    history.replaceState(null, '', url);
    apresentar({
      tipo: 'time', stats: ordem[0].stats, rival: null, membros: comCommits.map((c) => c.stats), cartoes: renderTime(lados),
      trilha: comporTrilha(ordem[0].stats), cena, rotulo: `pódio de ${comCommits.length} perfis`,
    });
    surpresas(...comCommits.map((c) => c.perfil.usuario));
  } catch (e) {
    falhou(e, 'erro-time');
  }
}

$('form-time').addEventListener('submit', (e) => {
  e.preventDefault();
  const campos = [...(e.currentTarget as HTMLFormElement).querySelectorAll('input')].map((i) => i.value.trim()).filter(Boolean);
  const validos = campos.map((c) => usuarioValido(c));
  if (validos.some((v) => !v)) { $('erro-time').textContent = 'Algum usuário está escrito errado. Use só o @ do GitHub.'; return; }
  const unicos = [...new Map((validos as string[]).map((v) => [v.toLowerCase(), v])).values()];
  if (unicos.length < 2) { $('erro-time').textContent = 'Coloque pelo menos dois perfis diferentes.'; return; }
  void analisarTime(unicos.slice(0, 5));
});

// ---------- Easter eggs ----------
function surpresas(...usuarios: string[]): void {
  const nomes = usuarios.map((u) => u.toLowerCase());
  if (nomes.includes('torvalds')) setTimeout(() => avisar('O criador do Git está na área. Respeita o commit.'), 1200);
  else if (nomes.includes('joaocarpim')) setTimeout(() => avisar('Você achou o criador do commitei. Deixa uma estrela pra ele.'), 1200);
  else if (nomes.includes('octocat')) setTimeout(() => avisar('Miau. O mascote do GitHub também commita.'), 1200);
}

function chuvaDeConfete(): void {
  if (reduzir) return;
  const cores = ['#FFC529', '#FF3E8E', '#5BE49B', '#4F61F6', '#FFFFFF'];
  for (let i = 0; i < 90; i++) {
    const c = document.createElement('i');
    c.className = 'confete-tela';
    c.style.left = `${Math.random() * 100}vw`;
    c.style.background = cores[i % cores.length];
    c.style.animationDelay = `${Math.random() * 0.8}s`;
    c.style.animationDuration = `${2 + Math.random() * 1.5}s`;
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 4000);
  }
}

(function segredos(): void {
  const konami = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let pos = 0;
  let digitado = '';
  window.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).tagName === 'INPUT' || historia.aberta()) return;
    pos = e.key === konami[pos] || e.key.toLowerCase() === konami[pos] ? pos + 1 : e.key === konami[0] ? 1 : 0;
    if (pos === konami.length) {
      pos = 0;
      // Modo turbo: a trilha acelera e chove confete.
      const turbo = { ...trilhaAtual, bpm: Math.round(trilhaAtual.bpm * 1.25), segundos: trilhaAtual.segundos / 1.25, nome: `${trilhaAtual.nome} (turbo)` };
      trocarTrilha(turbo);
      if (!musica.tocando) ligarSom(true);
      chuvaDeConfete();
      avisar('Modo turbo ativado. Você é das antigas.');
    }
    if (e.key.length === 1) {
      digitado = (digitado + e.key.toLowerCase()).slice(-6);
      if (digitado === 'sextou') {
        avisar('Sextou! Nada de deploy depois das 16h, combinado?');
        document.getElementById('mascote')?.dispatchEvent(new Event('pointerenter'));
      }
    }
  });
  // De madrugada, a estrela do rodapé está com sono.
  const hora = new Date().getHours();
  if (hora < 6) document.getElementById('mascote')?.classList.add('dormindo');
})();

$('form-perfil').addEventListener('submit', (e) => {
  e.preventDefault();
  const u = usuarioValido($<HTMLInputElement>('usuario').value);
  if (!u) { $('erro-perfil').textContent = 'Digite um usuário do GitHub, como joaocarpim.'; return; }
  void analisarPerfil(u);
});

$('form-versus').addEventListener('submit', (e) => {
  e.preventDefault();
  const a = usuarioValido($<HTMLInputElement>('vs-a').value);
  const b = usuarioValido($<HTMLInputElement>('vs-b').value);
  if (!a || !b) { $('erro-versus').textContent = 'Preencha os dois usuários do GitHub.'; return; }
  if (a.toLowerCase() === b.toLowerCase()) { $('erro-versus').textContent = 'Escolha dois perfis diferentes.'; return; }
  void analisarVersus(a, b);
});

$('ver-exemplo').addEventListener('click', () => {
  const cena = cenaPerfil(statsExemplo, null, trilhaExemplo);
  apresentar({ tipo: 'perfil', stats: statsExemplo, rival: null, cartoes: cartoesExemploCompletos(), trilha: trilhaExemplo, cena, rotulo: 'resumo do exemplo' });
});

$('rever').addEventListener('click', () => { if (atual) apresentar(atual); });

// ---------- Prévias do versus e do time ----------
(function previas(): void {
  const COROA = '<svg class="coroa-arena" viewBox="0 0 100 62" aria-hidden="true"><path d="M2 60V16l26 20L50 2l22 34 26-20v44z" fill="#FFC529" stroke="#15152B" stroke-width="5" stroke-linejoin="round"/></svg>';
  const fotoDe = (u: string): string => `https://avatars.githubusercontent.com/${encodeURIComponent(u)}?s=160`;
  const iniciais = (u: string): string => u.replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';

  // Foto dentro de um círculo: mostra a imagem quando carrega, as iniciais quando não.
  function pintarFoto(caixa: Element, usuario: string | null, reserva: string): void {
    const img = caixa.querySelector('img');
    const texto = caixa.querySelector('span');
    if (!img || !texto) return;
    texto.textContent = usuario ? iniciais(usuario) : reserva;
    if (!usuario) { img.hidden = true; img.removeAttribute('src'); return; }
    img.onload = () => { img.hidden = false; };
    img.onerror = () => { img.hidden = true; };
    img.src = fotoDe(usuario);
  }

  // Foto pequena dentro do campo de texto.
  function fotoNoCampo(input: HTMLInputElement, aoMudar: (u: string | null) => void): void {
    const alvo = input.parentElement?.querySelector<HTMLElement>('.foto-campo');
    if (!alvo) return;
    const reserva = alvo.textContent || '@';
    let timer = 0;
    input.addEventListener('input', () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const u = usuarioValido(input.value);
        aoMudar(u);
        if (!u) { alvo.textContent = reserva; alvo.classList.remove('tem-foto'); return; }
        const img = new Image();
        img.alt = '';
        img.onload = () => { alvo.replaceChildren(img); alvo.classList.add('tem-foto'); };
        img.onerror = () => { alvo.textContent = iniciais(u); alvo.classList.remove('tem-foto'); };
        img.src = fotoDe(u);
      }, 380);
    });
  }

  // Arena: barras disputando, placar subindo e coroa caindo, em ciclo.
  const arena = $('arena');
  const ladoA = arena.querySelector<HTMLElement>('.arena-a')!;
  const ladoB = arena.querySelector<HTMLElement>('.arena-b')!;
  ladoA.insertAdjacentHTML('afterbegin', COROA);
  ladoB.insertAdjacentHTML('afterbegin', COROA);
  const linhas = [...arena.querySelectorAll<HTMLElement>('.arena-duelo')];
  const pa = arena.querySelector<HTMLElement>('.pa')!;
  const pb = arena.querySelector<HTMLElement>('.pb')!;
  const vs = arena.querySelector<HTMLElement>('.arena-vs')!;
  const rodadaTexto = arena.querySelector<HTMLElement>('.arena-rodada')!;
  const FAIXAS: [number, number, (v: number) => string][] = [
    [90, 900, (v) => v.toLocaleString('pt-BR')], [30, 260, String], [3, 60, (v) => `${v} d`], [2, 40, (v) => `${v}%`], [0, 60, String],
  ];
  let rodada = 0;
  let timers: number[] = [];
  const depois = (ms: number, f: () => void): void => { timers.push(window.setTimeout(f, ms)); };

  function rodar(): void {
    timers.forEach(clearTimeout);
    timers = [];
    rodada++;
    let a = 0;
    let b = 0;
    ladoA.classList.remove('campeao', 'perdeu');
    ladoB.classList.remove('campeao', 'perdeu');
    pa.textContent = '0';
    pb.textContent = '0';
    vs.classList.remove('bate'); void vs.offsetWidth; vs.classList.add('bate');
    rodadaTexto.textContent = `rodada 0 de ${linhas.length}`;
    linhas.forEach((l) => {
      l.style.setProperty('--a', '0%'); l.style.setProperty('--b', '0%');
      l.querySelectorAll('i').forEach((i) => i.classList.remove('vence'));
      const pai = l.parentElement!;
      pai.querySelector('.va')!.textContent = '';
      pai.querySelector('.vb')!.textContent = '';
    });
    linhas.forEach((l, i) => {
      depois(700 + i * 520, () => {
        const [min, max, texto] = FAIXAS[i];
        const va = min + Math.round(Math.random() * (max - min));
        let vb = min + Math.round(Math.random() * (max - min));
        if (vb === va) vb = Math.max(min, va - 1) === va ? va + 1 : va - 1;
        const topo = Math.max(va, vb, 1);
        l.style.setProperty('--a', `${Math.max(8, (va / topo) * 100)}%`);
        l.style.setProperty('--b', `${Math.max(8, (vb / topo) * 100)}%`);
        const pai = l.parentElement!;
        pai.querySelector('.va')!.textContent = texto(va);
        pai.querySelector('.vb')!.textContent = texto(vb);
        rodadaTexto.textContent = `rodada ${i + 1} de ${linhas.length}`;
        depois(500, () => {
          const ganhouA = va > vb;
          l.querySelector(ganhouA ? '.ba' : '.bb')!.classList.add('vence');
          if (ganhouA) a++; else b++;
          pa.textContent = String(a);
          pb.textContent = String(b);
        });
      });
    });
    depois(700 + linhas.length * 520 + 700, () => {
      const venceu = a > b ? ladoA : ladoB;
      venceu.classList.add('campeao');
      (venceu === ladoA ? ladoB : ladoA).classList.add('perdeu');
    });
  }

  function atualizarArena(): void {
    const a = usuarioValido($<HTMLInputElement>('vs-a').value);
    const b = usuarioValido($<HTMLInputElement>('vs-b').value);
    pintarFoto(ladoA.querySelector('.arena-foto')!, a, 'VC');
    pintarFoto(ladoB.querySelector('.arena-foto')!, b, 'AM');
    ladoA.querySelector('.arena-nome')!.textContent = a ? `@${a}` : '@voce';
    ladoB.querySelector('.arena-nome')!.textContent = b ? `@${b}` : '@amigo';
  }
  fotoNoCampo($<HTMLInputElement>('vs-a'), () => { atualizarArena(); rodar(); });
  fotoNoCampo($<HTMLInputElement>('vs-b'), () => { atualizarArena(); rodar(); });

  // Mini pódio do time
  const podio = $('podio-mini');
  const lugares = [podio.querySelector('.pm-1')!, podio.querySelector('.pm-2')!, podio.querySelector('.pm-3')!];
  const camposTime = [...document.querySelectorAll<HTMLInputElement>('#form-time input')];
  function atualizarPodio(): void {
    const nomes = camposTime.map((c) => usuarioValido(c.value)).filter((u): u is string => Boolean(u));
    lugares.forEach((l, i) => {
      pintarFoto(l.querySelector('.arena-foto')!, nomes[i] ?? null, String(i + 1));
      l.querySelector('strong')!.textContent = nomes[i] ? `@${nomes[i]}` : `@pessoa-${i + 1}`;
    });
    podio.querySelectorAll('.pm-pequeno').forEach((el, k) => pintarFoto(el.querySelector('.arena-foto')!, nomes[k + 3] ?? null, String(k + 4)));
    const ordemCategorias = [0, 1, 0, 2];
    podio.querySelectorAll<HTMLElement>('[data-cat]').forEach((el, k) => {
      const idx = nomes.length ? (ordemCategorias[k] + k) % Math.max(nomes.length, 1) : ordemCategorias[k];
      el.textContent = nomes[idx] ? `@${nomes[idx]}` : `@pessoa-${ordemCategorias[k] + 1}`;
    });
  }
  camposTime.forEach((c) => fotoNoCampo(c, () => { atualizarPodio(); subirPodio(); }));
  function subirPodio(): void {
    podio.classList.remove('subiu');
    void podio.offsetWidth;
    requestAnimationFrame(() => podio.classList.add('subiu'));
  }

  // Miniaturas clicáveis dos cartões de exemplo.
  function miniaturas(alvo: HTMLElement, cartoes: Cartao[], abrir: (i: number) => void): void {
    alvo.innerHTML = cartoes.map((c, i) => `<button type="button" class="mini-cartao" data-i="${i}" ><span class="so-leitor">Ver o exemplo a partir do cartão ${c.titulo}</span>${c.svg.replace('<svg ', '<svg aria-hidden="true" focusable="false" ')}</button>`).join('');
    alvo.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('.mini-cartao');
      if (b) abrir(Number(b.dataset.i));
    });
  }
  const exemploVersus = (): Analise => {
    const a = statsExemplo;
    const b = exemplosTime()[1];
    return { tipo: 'versus', stats: a, rival: b, cartoes: renderVersus({ stats: a, avatar: null }, { stats: b, avatar: null }), trilha: trilhaExemplo, cena: cenaVersus(a, b, null, null), rotulo: 'versus de exemplo' };
  };
  const exemploTime = (): Analise => {
    const lados = exemplosTime().map((st) => ({ stats: st, avatar: null }));
    const ordem = ordenarTime(lados);
    return { tipo: 'time', stats: ordem[0].stats, rival: null, membros: exemplosTime(), cartoes: renderTime(lados), trilha: trilhaExemplo, cena: cenaTime(ordem.map((l) => ({ stats: l.stats, img: null, xp: xpDe(l.stats) }))), rotulo: 'pódio de exemplo' };
  };
  // As miniaturas só são desenhadas quando a seção chega perto da tela.
  const montarQuandoPerto = (alvo: HTMLElement, montar: () => void): void => {
    if (!('IntersectionObserver' in window)) { montar(); return; }
    const o = new IntersectionObserver((itens) => { if (itens.some((i) => i.isIntersecting)) { o.disconnect(); montar(); } }, { rootMargin: '800px 0px' });
    o.observe(alvo);
  };
  montarQuandoPerto($('mini-versus'), () => {
    const vsDemo = exemploVersus();
    miniaturas($('mini-versus'), vsDemo.cartoes, (i) => { atual = vsDemo; trocarTrilha(vsDemo.trilha); historia.abrir(conteudoDe(vsDemo), i); });
  });
  montarQuandoPerto($('mini-time'), () => {
    const timeDemo = exemploTime();
    miniaturas($('mini-time'), timeDemo.cartoes, (i) => { atual = timeDemo; trocarTrilha(timeDemo.trilha); historia.abrir(conteudoDe(timeDemo), i); });
  });

  // Colar "ana, bia, caio" no primeiro campo do time distribui pelos outros.
  camposTime[0].addEventListener('paste', (e) => {
    const texto = e.clipboardData?.getData('text') || '';
    const nomes = texto.split(/[\s,;]+/).map((t) => usuarioValido(t)).filter((u): u is string => Boolean(u));
    if (nomes.length < 2) return;
    e.preventDefault();
    camposTime.forEach((c, i) => { c.value = nomes[i] || ''; c.dispatchEvent(new Event('input')); });
  });

  // Duelos lendários: um clique já começa.
  document.querySelectorAll<HTMLButtonElement>('.chip-duelo').forEach((b) => b.addEventListener('click', () => {
    $<HTMLInputElement>('vs-a').value = b.dataset.a || '';
    $<HTMLInputElement>('vs-b').value = b.dataset.b || '';
    atualizarArena();
    void analisarVersus(b.dataset.a || '', b.dataset.b || '');
  }));

  if (reduzir) {
    linhas.forEach((l, i) => { l.style.setProperty('--a', `${[80, 62, 45, 70, 30][i]}%`); l.style.setProperty('--b', `${[55, 74, 38, 40, 52][i]}%`); });
    podio.classList.add('subiu');
    return;
  }
  // Só anima quando a seção está na tela.
  let ciclo = 0;
  new IntersectionObserver((itens) => {
    for (const it of itens) {
      if (it.target === arena) {
        clearInterval(ciclo);
        // Até 3 rodadas seguidas e para (nada fica se mexendo sozinho para sempre); passar o mouse ou focar pausa.
        if (it.isIntersecting) {
          let vezes = 1;
          rodar();
          ciclo = window.setInterval(() => {
            if (arena.matches(':hover, :focus-within')) return;
            if (++vezes > 3) { clearInterval(ciclo); return; }
            rodar();
          }, 7600);
        }
      } else if (it.isIntersecting) {
        subirPodio();
      } else {
        podio.classList.remove('subiu');
      }
    }
  }, { threshold: 0.35 }).observe(arena);
  new IntersectionObserver((itens) => {
    for (const it of itens) { if (it.isIntersecting) subirPodio(); else podio.classList.remove('subiu'); }
  }, { threshold: 0.35 }).observe(podio);
  void rodada;
})();

// ---------- Estrela no repositório ----------
(function estrela(): void {
  fetch('https://api.github.com/repos/joaocarpim/commitei', { headers: { Accept: 'application/vnd.github+json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((repo: { stargazers_count: number; forks_count: number; description: string | null } | null) => {
      if (!repo) return;
      $('repo-estrelas').textContent = repo.stargazers_count.toLocaleString('pt-BR');
      $('repo-forks').textContent = repo.forks_count.toLocaleString('pt-BR');
      if (repo.description) $('repo-desc').textContent = repo.description;
    })
    .catch(() => { /* sem rede: fica o texto padrão */ });

  const mascote = $('mascote');
  const festa = (): void => {
    if (reduzir) return;
    mascote.classList.remove('pulou');
    void mascote.offsetWidth;
    mascote.classList.add('pulou');
    const cores = ['#FFC529', '#FF3E8E', '#5BE49B', '#4F61F6', '#FFFFFF'];
    for (let i = 0; i < 26; i++) {
      const c = document.createElement('i');
      c.className = 'confete';
      const ang = (Math.PI * 2 * i) / 26 + Math.random() * 0.3;
      const dist = 140 + Math.random() * 120;
      c.style.setProperty('--dx', `${Math.cos(ang) * dist}px`);
      c.style.setProperty('--dy', `${Math.sin(ang) * dist - 60}px`);
      c.style.setProperty('--giro', `${Math.random() * 720 - 360}deg`);
      c.style.background = cores[i % cores.length];
      mascote.appendChild(c);
      setTimeout(() => c.remove(), 1200);
    }
  };
  mascote.addEventListener('pointerenter', festa);
  $('dar-estrela').addEventListener('click', festa);
  $('cartao-repo').addEventListener('pointerenter', festa);
})();

// ---------- Movimento: batida e rolagem ----------
(function movimento(): void {
  const raiz = document.documentElement;
  const meses = [...document.querySelectorAll<HTMLElement>('#partitura .mes')];
  const secoes = [...document.querySelectorAll<HTMLElement>('.secao')];
  const esteira = document.querySelector<HTMLElement>('.esteira');
  let pulso = 0;
  let base = 0;
  let rolagemAlvo = window.scrollY;
  let rolagem = rolagemAlvo;
  let velocidade = 0;
  let mesAnterior = -2;
  window.addEventListener('scroll', () => { rolagemAlvo = window.scrollY; }, { passive: true });
  let ultimoQuadro = performance.now();
  const quadro = (agora: number): void => {
    const dt = Math.min(250, agora - ultimoQuadro);
    ultimoQuadro = agora;
    const e = musica.energia();
    base += (e - base) * (1 - Math.exp(-dt / 600));
    const golpe = Math.min(1, Math.max(0, (e - base) * 9));
    pulso = Math.max(golpe, pulso * Math.exp(-dt / 140));
    raiz.style.setProperty('--pulso', pulso.toFixed(3));
    const m = musica.compasso();
    if (m !== mesAnterior) { meses.forEach((el, i) => el.classList.toggle('ativo', i === m)); mesAnterior = m; }
    if (!reduzir) {
      const antes = rolagem;
      rolagem += (rolagemAlvo - rolagem) * 0.12;
      velocidade = velocidade * 0.9 + (rolagem - antes) * 0.1;
      const max = Math.max(1, raiz.scrollHeight - window.innerHeight);
      raiz.style.setProperty('--rolar', (rolagem / max).toFixed(4));
      raiz.style.setProperty('--y', rolagem.toFixed(1));
      raiz.style.setProperty('--vel', Math.max(-40, Math.min(40, velocidade)).toFixed(2));
      const alto = window.innerHeight;
      for (const sec of secoes) {
        const r = sec.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (alto - r.top) / (alto * 0.7)));
        sec.style.setProperty('--p', p.toFixed(3));
      }
      if (esteira) {
        const r = esteira.getBoundingClientRect();
        esteira.style.setProperty('--desloc', ((alto - r.top) * 0.35).toFixed(1));
      }
    }
    requestAnimationFrame(quadro);
  };
  requestAnimationFrame(quadro);
})();

// ---------- Revelar seções ao rolar ----------
if (!reduzir && 'IntersectionObserver' in window) {
  const obs = new IntersectionObserver((itens) => {
    for (const it of itens) if (it.isIntersecting) { it.target.classList.add('visivel'); obs.unobserve(it.target); }
  }, { threshold: 0.15 });
  document.querySelectorAll('.secao .miolo').forEach((el) => { el.classList.add('revelar'); obs.observe(el); });
  document.querySelectorAll<HTMLElement>('.destaques li, .regras li, .repo-meta span').forEach((el, i, todos) => {
    const irmaos = [...todos].filter((x) => x.parentElement === el.parentElement);
    el.style.setProperty('--i', String(irmaos.indexOf(el)));
    el.classList.add('cascata');
    obs.observe(el);
  });
}

// ---------- Link direto: ?u=usuario&vs=outro ----------
const params = new URLSearchParams(window.location.search);
const inicial = usuarioValido(params.get('u') || '');
const rivalInicial = usuarioValido(params.get('vs') || '');
const timeInicial = (params.get('time') || '').split(',').map((u) => usuarioValido(u)).filter((u): u is string => Boolean(u)).slice(0, 5);
if (timeInicial.length >= 2) {
  void analisarTime(timeInicial);
} else if (inicial && rivalInicial) {
  $<HTMLInputElement>('vs-a').value = inicial;
  $<HTMLInputElement>('vs-b').value = rivalInicial;
  void analisarVersus(inicial, rivalInicial);
} else if (inicial) {
  $<HTMLInputElement>('usuario').value = inicial;
  void analisarPerfil(inicial);
}
