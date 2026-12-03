import './estilo.css';
import { calcular } from './core/stats';
import { commitsDeDemonstracao } from './core/demo';
import { renderCartoes } from './core/render';
import { renderVersus } from './core/versus';
import { comporTrilha, type Composicao } from './core/musica';
import type { Cartao, Stats } from './core/tipos';
import { ClienteGithub, ErroGithub, usuarioValido, type Perfil, type Progresso } from './dados/github';
import { Tocador, gerarWav } from './ui/som';
import { baixarBlob, fotoComoDataUrl, imagemDe, paraPng, svgParaImagem } from './ui/imagem';
import { criarHistoria, type ConteudoHistoria } from './ui/historia';
import { cenaPerfil, cenaVersus, type Cena } from './ui/final';
import { formatoDeVideo, gravarVideo } from './ui/video';

const hoje = new Date();
const ANO = hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();
const reduzir = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;

document.querySelectorAll('[data-ano]').forEach((el) => { el.textContent = String(ANO); });

// ---------- Avisos ----------
let timerAviso = 0;
function avisar(texto: string): void {
  const el = $('aviso');
  el.textContent = texto;
  clearTimeout(timerAviso);
  timerAviso = window.setTimeout(() => { el.textContent = ''; }, 4200);
}

// ---------- Exemplo ----------
const statsExemplo = calcular(commitsDeDemonstracao(ANO), { ano: ANO, nome: 'Ana', usuario: 'ana', fonte: 'demo', estrelas: 48 });
const cartoesExemplo = renderCartoes(statsExemplo);
const trilhaExemplo = comporTrilha(statsExemplo);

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
  const metade = Math.ceil(cartoesExemplo.length / 2);
  const faixas: [string, Cartao[]][] = [['esteira-1', cartoesExemplo.slice(0, metade)], ['esteira-2', cartoesExemplo.slice(metade)]];
  for (const [id, lista] of faixas) {
    const html = lista.map((c) => `<div>${c.svg}</div>`).join('');
    $(id).innerHTML = html + html; // duplicado para o laço contínuo
  }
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
  tipo: 'perfil' | 'versus';
  stats: Stats;
  rival: Stats | null;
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

function montarAcoes(a: Analise): HTMLElement {
  const painel = document.createElement('div');
  painel.className = 'acoes-finais';
  const titulo = document.createElement('p');
  titulo.className = 'acoes-titulo';
  titulo.textContent = a.tipo === 'versus' ? 'Poste o resultado e marque o seu rival.' : 'Pronto. Agora é só postar.';
  const linha = document.createElement('div');
  linha.className = 'acoes-linha';
  const nota = document.createElement('p');
  nota.className = 'acoes-nota';

  const video = botaoAcao('Baixar vídeo', 'botao', async (b) => {
    if (!formatoDeVideo()) { avisar('Seu navegador não grava vídeo. Tente no Chrome, no Edge ou no Firefox.'); return; }
    gravando?.abort();
    gravando = new AbortController();
    b.disabled = true;
    nota.textContent = 'Gravando em tempo real. Deixe esta aba aberta até terminar.';
    try {
      const imagens = await Promise.all(a.cartoes.map((c) => svgParaImagem(c.svg)));
      const v = await gravarVideo(imagens, a.cena, a.trilha, (p) => { b.textContent = `Gravando ${Math.round(p * 100)}%`; }, gravando.signal);
      baixarBlob(v.blob, `commitei-${a.stats.usuario || 'exemplo'}${a.rival ? `-vs-${a.rival.usuario}` : ''}-${a.stats.ano}.${v.extensao}`);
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
  const link = botaoAcao('Copiar link', 'botao fantasma', async () => {
    if (a.stats.fonte !== 'github') { avisar('O exemplo não tem link. Analise um perfil do GitHub.'); return; }
    try { await navigator.clipboard.writeText(window.location.href); avisar('Link copiado. Quem abrir vê o mesmo resultado.'); }
    catch { avisar(window.location.href); }
  });
  const trilha = botaoAcao('Baixar trilha', 'botao fantasma', async (b) => {
    b.disabled = true;
    try { baixarBlob(await gerarWav(a.trilha), `commitei-${a.stats.usuario || 'exemplo'}-trilha.wav`); }
    catch (e) { avisar((e as Error).message); } finally { b.disabled = false; }
  });
  const denovo = botaoAcao('Ver de novo', 'botao fantasma', () => historia.abrir(conteudoDe(a)));
  linha.append(video, cartoes, link, trilha, denovo);
  painel.append(titulo, linha, nota);

  if (a.tipo === 'perfil') {
    const form = document.createElement('form');
    form.className = 'acoes-desafio';
    form.noValidate = true;
    form.innerHTML = `<label for="desafio-rival">Desafie alguém</label><div class="campo-usuario"><span class="arroba" aria-hidden="true">@</span><input id="desafio-rival" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="usuario-do-amigo"><button class="botao" type="submit">Comparar</button></div>`;
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const b = usuarioValido((form.querySelector('input') as HTMLInputElement).value);
      if (!b) { nota.textContent = 'Digite o usuário do GitHub de quem você quer desafiar.'; return; }
      if (a.stats.usuario && b.toLowerCase() === a.stats.usuario.toLowerCase()) { nota.textContent = 'Escolha outra pessoa.'; return; }
      void analisarVersus(a.stats.usuario || 'ana', b, a.stats.fonte === 'demo' ? { stats: a.stats, perfil: { usuario: 'ana', nome: 'Ana', avatar: '', estrelas: 48 }, foto: null } : null);
    });
    painel.append(form);
  }
  return painel;
}

function conteudoDe(a: Analise): ConteudoHistoria {
  return { cartoes: a.cartoes, cena: a.cena, acoes: montarAcoes(a), rotulo: a.rotulo };
}

function apresentar(a: Analise): void {
  atual = a;
  trocarTrilha(a.trilha);
  $('rever').hidden = true;
  historia.abrir(conteudoDe(a));
}

// ---------- Busca no GitHub ----------
interface Carregado { stats: Stats; perfil: Perfil; foto: string | null }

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

const CACHE = 'commitei:v2:';
function lerCache(usuario: string): Carregado | null {
  try {
    const bruto = sessionStorage.getItem(`${CACHE}${usuario.toLowerCase()}:${ANO}`);
    return bruto ? JSON.parse(bruto) : null;
  } catch { return null; }
}
function gravarCache(usuario: string, valor: Carregado): void {
  try { sessionStorage.setItem(`${CACHE}${usuario.toLowerCase()}:${ANO}`, JSON.stringify(valor)); }
  catch { /* sem espaço: segue sem cache */ }
}

async function buscar(usuario: string, sinal: AbortSignal, base = 0, faixa = 90): Promise<Carregado> {
  const cache = lerCache(usuario);
  if (cache) return cache;
  const titulo = `Lendo os commits de @${usuario}`;
  historia.carregando(`Procurando @${usuario}`, '', base + 2);
  const cliente = new ClienteGithub(undefined, contagemEspera(titulo));
  const { perfil, repos } = await cliente.perfil(usuario, sinal);
  const foto = fotoComoDataUrl(`${perfil.avatar}${perfil.avatar.includes('?') ? '&' : '?'}s=320`, sinal);
  const commits = await cliente.commits(perfil.usuario, ANO, progressoDe(titulo, base + 4, faixa - 8), sinal);
  if (commits.length) {
    historia.carregando(titulo, 'Descobrindo as linguagens', base + faixa - 3);
    await cliente.linguagens(commits, repos, sinal);
  }
  const stats = calcular(commits, { ano: ANO, nome: perfil.nome.split(/\s+/)[0], usuario: perfil.usuario, fonte: 'github', estrelas: perfil.estrelas });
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
  historia.fechar();
  $(campo).textContent = e instanceof ErroGithub ? e.message : 'Algo deu errado ao falar com o GitHub. Tente de novo.';
  $(campo).scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'center' });
}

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
    apresentar({ tipo: 'perfil', stats: eu.stats, rival: null, cartoes: renderCartoes(eu.stats), trilha, cena, rotulo: `resumo de @${eu.perfil.usuario}` });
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
  } catch (e) {
    falhou(e, 'erro-versus');
  }
}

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
  apresentar({ tipo: 'perfil', stats: statsExemplo, rival: null, cartoes: cartoesExemplo, trilha: trilhaExemplo, cena, rotulo: 'resumo do exemplo' });
});

$('rever').addEventListener('click', () => { if (atual) apresentar(atual); });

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
if (inicial && rivalInicial) {
  $<HTMLInputElement>('vs-a').value = inicial;
  $<HTMLInputElement>('vs-b').value = rivalInicial;
  void analisarVersus(inicial, rivalInicial);
} else if (inicial) {
  $<HTMLInputElement>('usuario').value = inicial;
  void analisarPerfil(inicial);
}
