import './estilo.css';
import { calcular } from './core/stats';
import { commitsDeDemonstracao } from './core/demo';
import { renderCartoes, resumoDe } from './core/render';
import { comporTrilha, type Composicao } from './core/musica';
import type { Cartao, OpcoesCartao, Resumo, Stats } from './core/tipos';
import { ClienteGithub, ErroGithub, usuarioValido, type Perfil, type Progresso } from './dados/github';
import { comandoUnix, comandoWindows, lerLog } from './dados/importar';
import { Tocador, gerarWav } from './ui/som';
import { baixarBlob, copiarPng, paraPng } from './ui/imagem';
import { criarHistoria } from './ui/historia';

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

// ---------- Estado do resultado ----------
interface Atual {
  stats: Stats;
  perfil: Perfil | null;
  trilha: Composicao;
  rival: Resumo | null;
}

let atual: Atual | null = null;
let cartoes: Cartao[] = [];
const opcoes: Omit<OpcoesCartao, 'rival'> = { nome: '', mostrarRepos: false, mensagem: 0 };
let controle: AbortController | null = null;
let timerEspera = 0;

const historia = criarHistoria({
  cartoes: () => cartoes,
  somLigado: () => somLigado,
  ligarSom,
  pausarSom,
  bpm: () => atual?.trilha.bpm ?? 90,
  baixar: (i) => baixar(i),
  avisar,
});

function nomeArquivo(i: number): string {
  return `commitei-${atual?.stats.ano ?? ANO}-${String(i + 1).padStart(2, '0')}-${cartoes[i].id}.png`;
}

async function baixar(i: number): Promise<void> {
  baixarBlob(await paraPng(cartoes[i].svg), nomeArquivo(i));
}

function desenharCartoes(): void {
  if (!atual) return;
  cartoes = renderCartoes(atual.stats, { ...opcoes, rival: atual.rival });
  $('contagem').textContent = `${cartoes.length} cartões. Clique em um para ver em tela cheia.`;
  $('grade-cartoes').innerHTML = cartoes.map((c, i) => `
    <figure class="cartao" style="animation-delay:${Math.min(i, 10) * 40}ms">
      <button type="button" class="cartao-abrir" data-abrir="${i}" aria-label="Abrir o cartão ${i + 1}, ${c.titulo}, em tela cheia">${c.svg}</button>
      <figcaption><span>${i + 1}. ${c.titulo}</span><div>
        <button type="button" class="botao pequeno" data-baixar="${i}">PNG</button>
        <button type="button" class="botao fantasma pequeno" data-copiar="${i}">Copiar</button>
      </div></figcaption>
    </figure>`).join('');
}

$('grade-cartoes').addEventListener('click', (e) => {
  const alvo = e.target as HTMLElement;
  const abrir = alvo.closest<HTMLElement>('[data-abrir]');
  if (abrir) { historia.abrir(Number(abrir.dataset.abrir), false); return; }
  const b = alvo.closest<HTMLButtonElement>('[data-baixar],[data-copiar]');
  if (!b) return;
  b.disabled = true;
  const i = Number(b.dataset.baixar ?? b.dataset.copiar);
  const acao = b.dataset.baixar !== undefined
    ? baixar(i)
    : copiarPng(cartoes[i].svg).then(() => avisar('Imagem copiada. É só colar no post.'), () => avisar('Seu navegador não deixou copiar. Use "PNG".'));
  acao.catch((er: Error) => avisar(er.message)).finally(() => { b.disabled = false; });
});

function contarAte(el: HTMLElement, alvo: number): void {
  if (reduzir || alvo < 10) { el.textContent = alvo.toLocaleString('pt-BR'); return; }
  const inicio = performance.now();
  const passo = (agora: number): void => {
    const p = Math.min(1, (agora - inicio) / 1100);
    el.textContent = Math.round(alvo * (1 - Math.pow(1 - p, 3))).toLocaleString('pt-BR');
    if (p < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

function mostrarResultado(stats: Stats, perfil: Perfil | null, rival: Resumo | null = null): void {
  const trilha = comporTrilha(stats);
  atual = { stats, perfil, trilha, rival };
  trocarTrilha(trilha);
  opcoes.nome = stats.nome;
  opcoes.mensagem = 0;
  $('carregando').hidden = true;
  $('painel-resultado').hidden = false;

  const avatar = $<HTMLImageElement>('avatar');
  avatar.hidden = !perfil;
  if (perfil) avatar.src = `${perfil.avatar}${perfil.avatar.includes('?') ? '&' : '?'}s=176`;
  $('fonte-dados').textContent =
    stats.fonte === 'github' ? `@${stats.usuario}, commits públicos de ${stats.ano}`
    : stats.fonte === 'log' ? `Importado do seu computador, ${stats.ano}`
    : `Exemplo com dados inventados, ${stats.ano}`;
  const nome = stats.nome ? stats.nome.charAt(0).toUpperCase() + stats.nome.slice(1) : '';
  $('titulo-resultado').textContent = nome ? `${nome} em ${stats.ano}` : `Seu ${stats.ano}`;
  const numeros: [number, string][] = [[stats.total, 'commits'], [stats.dias, 'dias ativos'], [stats.sequencia.dias, 'dias seguidos'], [stats.nRepos, 'repositórios']];
  if (stats.estrelas !== null) numeros.push([stats.estrelas, 'estrelas']);
  $('numeros').innerHTML = numeros.map(([, r]) => `<li><strong>0</strong>${r}</li>`).join('');
  $('numeros').querySelectorAll('strong').forEach((el, i) => contarAte(el, numeros[i][0]));

  $('trilha-nome').textContent = trilha.nome;
  $('trilha-info').textContent = `${trilha.tom}, ${trilha.bpm} bpm, ${Math.round(trilha.segundos)} s`;
  $<HTMLInputElement>('nome-cartao').value = stats.nome;
  $<HTMLInputElement>('mostrar-repos').checked = false;
  opcoes.mostrarRepos = false;

  const seletor = $<HTMLSelectElement>('mensagem');
  seletor.innerHTML = '';
  $('bloco-mensagem').hidden = !stats.desesperadas.length;
  stats.desesperadas.forEach((m, i) => seletor.add(new Option(`${m.msg.length > 48 ? `${m.msg.slice(0, 47)}…` : m.msg} (${m.data.slice(8, 10)}/${m.data.slice(5, 7)})`, String(i))));
  if (stats.desesperadas.length) seletor.add(new Option('Não mostrar esse cartão', '-1'));

  desenharCartoes();
  $('resultado').scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
}

// ---------- Carregar do GitHub ----------
function mostrarCarregando(titulo: string): void {
  $('resultado').hidden = false;
  $('painel-resultado').hidden = true;
  $('carregando').hidden = false;
  $('carregando-titulo').textContent = titulo;
  $('carregando-detalhe').textContent = '';
  $('barra-progresso').style.width = '4%';
  $('resultado').scrollIntoView({ behavior: reduzir ? 'auto' : 'smooth', block: 'start' });
}

function progresso(p: Progresso): void {
  clearInterval(timerEspera);
  const pct = p.total ? Math.min(96, 8 + (p.recebidos / p.total) * 88) : 10;
  $('barra-progresso').style.width = `${pct}%`;
  $('carregando-detalhe').textContent = p.total ? `${p.recebidos.toLocaleString('pt-BR')} de ${p.total.toLocaleString('pt-BR')} commits` : '';
}

function contagemEspera(ate: number): void {
  clearInterval(timerEspera);
  const atualizar = (): void => {
    const s = Math.max(0, Math.ceil((ate - Date.now()) / 1000));
    $('carregando-detalhe').textContent = `O GitHub pediu uma pausa entre as buscas. Continuo sozinho em ${s} s.`;
    if (s <= 0) clearInterval(timerEspera);
  };
  atualizar();
  timerEspera = window.setInterval(atualizar, 500);
}

const CACHE = 'commitei:v1:';
function lerCache(usuario: string, ano: number): { stats: Stats; perfil: Perfil } | null {
  try {
    const bruto = sessionStorage.getItem(`${CACHE}${usuario.toLowerCase()}:${ano}`);
    return bruto ? JSON.parse(bruto) : null;
  } catch { return null; }
}
function gravarCache(usuario: string, ano: number, valor: { stats: Stats; perfil: Perfil }): void {
  try { sessionStorage.setItem(`${CACHE}${usuario.toLowerCase()}:${ano}`, JSON.stringify(valor)); } catch { /* sem espaço: segue sem cache */ }
}

async function buscarStats(usuario: string, sinal: AbortSignal, titulo: string): Promise<{ stats: Stats; perfil: Perfil }> {
  const cache = lerCache(usuario, ANO);
  if (cache) return cache;
  $('carregando-titulo').textContent = titulo;
  const cliente = new ClienteGithub(undefined, contagemEspera);
  const { perfil, repos } = await cliente.perfil(usuario, sinal);
  $('carregando-titulo').textContent = `Lendo os commits de @${perfil.usuario}`;
  const commits = await cliente.commits(perfil.usuario, ANO, progresso, sinal);
  if (commits.length) {
    $('carregando-detalhe').textContent = 'Descobrindo as linguagens';
    await cliente.linguagens(commits, repos, sinal);
  }
  const stats = calcular(commits, { ano: ANO, nome: perfil.nome.split(/\s+/)[0], usuario: perfil.usuario, fonte: 'github', estrelas: perfil.estrelas });
  const valor = { stats, perfil };
  gravarCache(usuario, ANO, valor);
  return valor;
}

function atualizarEndereco(usuario: string | null, rival: string | null): void {
  const url = new URL(window.location.href);
  url.search = '';
  if (usuario) url.searchParams.set('u', usuario);
  if (rival) url.searchParams.set('vs', rival);
  history.replaceState(null, '', url);
}

function mensagemDeErro(e: unknown): string {
  if (e instanceof ErroGithub) return e.message;
  return 'Algo deu errado ao falar com o GitHub. Tente de novo.';
}

async function carregar(usuario: string, rival: string | null = null, erroEm = 'erro-perfil'): Promise<void> {
  controle?.abort();
  controle = new AbortController();
  const sinal = controle.signal;
  $(erroEm).textContent = '';
  mostrarCarregando(`Procurando @${usuario}`);
  try {
    const eu = await buscarStats(usuario, sinal, `Procurando @${usuario}`);
    if (!eu.stats.total) throw new ErroGithub(`Não achei commits públicos de @${eu.perfil.usuario} em ${ANO}. Se o seu código é privado, use a importação logo abaixo.`, 'nao-encontrado');
    let resumoRival: Resumo | null = null;
    if (rival) {
      $('barra-progresso').style.width = '4%';
      const outro = await buscarStats(rival, sinal, `Procurando @${rival}`);
      resumoRival = resumoDe(outro.stats, outro.stats.nome);
    }
    mostrarResultado(eu.stats, eu.perfil, resumoRival);
    atualizarEndereco(eu.perfil.usuario, rival);
    if (resumoRival) historia.abrir(cartoes.length - 1, false);
  } catch (e) {
    if ((e as Error).name === 'AbortError') return;
    $('resultado').hidden = !atual;
    $('carregando').hidden = true;
    if (atual) $('painel-resultado').hidden = false;
    $(erroEm).textContent = mensagemDeErro(e);
    if (erroEm === 'erro-perfil') $('usuario').scrollIntoView({ behavior: 'smooth', block: 'center' });
  } finally {
    clearInterval(timerEspera);
  }
}

$('cancelar').addEventListener('click', () => {
  controle?.abort();
  $('carregando').hidden = true;
  if (atual) $('painel-resultado').hidden = false;
  else $('resultado').hidden = true;
});

$('form-perfil').addEventListener('submit', (e) => {
  e.preventDefault();
  const u = usuarioValido($<HTMLInputElement>('usuario').value);
  if (!u) { $('erro-perfil').textContent = 'Digite um usuário do GitHub, como joaocarpim.'; return; }
  void carregar(u);
});

$('form-versus').addEventListener('submit', (e) => {
  e.preventDefault();
  const a = usuarioValido($<HTMLInputElement>('vs-a').value);
  const b = usuarioValido($<HTMLInputElement>('vs-b').value);
  if (!a || !b) { $('erro-versus').textContent = 'Preencha os dois usuários do GitHub.'; return; }
  if (a.toLowerCase() === b.toLowerCase()) { $('erro-versus').textContent = 'Escolha dois perfis diferentes.'; return; }
  void carregar(a, b, 'erro-versus');
});

$('form-desafio').addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!atual) return;
  const b = usuarioValido($<HTMLInputElement>('rival').value);
  if (!b) { $('erro-desafio').textContent = 'Digite o usuário do GitHub de quem você quer desafiar.'; return; }
  const botao = (e.currentTarget as HTMLFormElement).querySelector('button')!;
  botao.disabled = true;
  $('erro-desafio').textContent = `Buscando @${b}…`;
  controle?.abort();
  controle = new AbortController();
  try {
    const cliente = new ClienteGithub(undefined, (ate) => { $('erro-desafio').textContent = `O GitHub pediu uma pausa. Continuo em ${Math.ceil((ate - Date.now()) / 1000)} s.`; });
    let outro = lerCache(b, ANO);
    if (!outro) {
      const { perfil, repos } = await cliente.perfil(b, controle.signal);
      const commits = await cliente.commits(perfil.usuario, ANO, (p) => { $('erro-desafio').textContent = `Lendo @${perfil.usuario}: ${p.recebidos} commits`; }, controle.signal);
      if (commits.length) await cliente.linguagens(commits, repos, controle.signal);
      outro = { stats: calcular(commits, { ano: ANO, nome: perfil.nome.split(/\s+/)[0], usuario: perfil.usuario, fonte: 'github', estrelas: perfil.estrelas }), perfil };
      gravarCache(b, ANO, outro);
    }
    atual.rival = resumoDe(outro.stats, outro.stats.nome);
    $('erro-desafio').textContent = '';
    desenharCartoes();
    if (atual.stats.fonte === 'github') atualizarEndereco(atual.stats.usuario, outro.perfil.usuario);
    historia.abrir(cartoes.length - 1, false);
  } catch (er) {
    if ((er as Error).name !== 'AbortError') $('erro-desafio').textContent = mensagemDeErro(er);
  } finally {
    botao.disabled = false;
  }
});

$('ver-exemplo').addEventListener('click', () => {
  $('resultado').hidden = false;
  mostrarResultado(statsExemplo, null);
});

// ---------- Ajustes e ações ----------
$<HTMLInputElement>('nome-cartao').addEventListener('input', (e) => { opcoes.nome = (e.target as HTMLInputElement).value; desenharCartoes(); });
$<HTMLInputElement>('mostrar-repos').addEventListener('change', (e) => { opcoes.mostrarRepos = (e.target as HTMLInputElement).checked; desenharCartoes(); });
$<HTMLSelectElement>('mensagem').addEventListener('change', (e) => { opcoes.mensagem = Number((e.target as HTMLSelectElement).value); desenharCartoes(); });
$('assistir').addEventListener('click', () => historia.abrir(0, true));
$('assistir-mudo').addEventListener('click', () => historia.abrir(0, false));
$('copiar-link').addEventListener('click', async () => {
  if (atual?.stats.fonte !== 'github') { avisar('O link só funciona para perfis do GitHub. Importações ficam só no seu navegador.'); return; }
  try { await navigator.clipboard.writeText(window.location.href); avisar('Link copiado. Quem abrir vê o mesmo resultado.'); }
  catch { avisar(window.location.href); }
});
$('baixar-todos').addEventListener('click', async (e) => {
  const b = e.currentTarget as HTMLButtonElement;
  b.disabled = true;
  try {
    for (let i = 0; i < cartoes.length; i++) {
      await baixar(i);
      await new Promise((r) => setTimeout(r, 350));
    }
    avisar(`Pronto: ${cartoes.length} imagens baixadas.`);
  } catch (er) { avisar((er as Error).message); } finally { b.disabled = false; }
});
$('baixar-trilha').addEventListener('click', async (e) => {
  if (!atual) return;
  const b = e.currentTarget as HTMLButtonElement;
  b.disabled = true;
  try {
    baixarBlob(await gerarWav(atual.trilha), `commitei-${atual.stats.ano}-trilha.wav`);
    avisar('Trilha baixada. Dá para usar no vídeo do post.');
  } catch (er) { avisar((er as Error).message); } finally { b.disabled = false; }
});

// ---------- Importação ----------
let aba: 'unix' | 'windows' = /Win/i.test(navigator.platform) ? 'windows' : 'unix';
function mostrarComando(): void {
  $('comando').textContent = aba === 'unix' ? comandoUnix(ANO) : comandoWindows(ANO);
  document.querySelectorAll<HTMLButtonElement>('.abas button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.aba === aba)));
  $('painel-comando').setAttribute('aria-labelledby', `aba-${aba}`);
}
document.querySelectorAll<HTMLButtonElement>('.abas button').forEach((b) => b.addEventListener('click', () => { aba = b.dataset.aba as typeof aba; mostrarComando(); }));
mostrarComando();
$('copiar-comando').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('comando').textContent || ''); avisar('Comando copiado. Cole no terminal, na pasta dos seus projetos.'); }
  catch { avisar('Selecione o comando e copie manualmente.'); }
});

function importar(arquivo: File): void {
  if (arquivo.size > 80 * 1024 * 1024) { avisar('Arquivo grande demais. Rode o comando numa pasta menor.'); return; }
  const leitor = new FileReader();
  leitor.onload = () => {
    const commits = lerLog(String(leitor.result), ANO);
    if (!commits.length) { avisar(`Não achei commits de ${ANO} nesse arquivo. Confira se ele veio do comando acima.`); return; }
    controle?.abort();
    $('resultado').hidden = false;
    mostrarResultado(calcular(commits, { ano: ANO, nome: '', fonte: 'log' }), null);
    atualizarEndereco(null, null);
  };
  leitor.onerror = () => avisar('Não consegui ler o arquivo.');
  leitor.readAsText(arquivo);
}
const soltar = $('soltar');
$<HTMLInputElement>('arquivo-log').addEventListener('change', (e) => {
  const input = e.target as HTMLInputElement;
  if (input.files?.[0]) importar(input.files[0]);
  input.value = '';
});
['dragenter', 'dragover'].forEach((ev) => soltar.addEventListener(ev, (e) => { e.preventDefault(); soltar.classList.add('arrastando'); }));
['dragleave', 'drop'].forEach((ev) => soltar.addEventListener(ev, () => soltar.classList.remove('arrastando')));
soltar.addEventListener('drop', (e) => {
  e.preventDefault();
  const f = (e as DragEvent).dataTransfer?.files[0];
  if (f) importar(f);
});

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
  document.querySelectorAll<HTMLElement>('.destaques li, .comparar tbody tr, details, .regras li').forEach((el, i, todos) => {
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
if (inicial) {
  $<HTMLInputElement>('usuario').value = inicial;
  void carregar(inicial, rivalInicial);
}
