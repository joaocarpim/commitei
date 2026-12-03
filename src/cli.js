import { readFileSync, writeFileSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { acharRepositorios, agruparRepositorios, coletar, emailsDoUsuario, nomeDoUsuario } from './git.js';
import { calcular } from './stats.js';
import { montarPagina } from './pagina.js';
import { resumoPublico, validarResumo } from './render.js';
import { commitsDeDemonstracao } from './demo.js';
import { resumoTerminal } from './terminal.js';

const AJUDA = `commitei: o Wrapped do seu ano de código, feito na sua máquina.

Uso:
  npx commitei [pasta] [opções]

A pasta pode ter vários projetos dentro (padrão: a pasta atual). O commitei acha
os repositórios, conta cada worktree uma vez e soma os commits seus no ano.

Opções:
  --ano 2026            ano a contar (padrão: o ano atual; em janeiro, o anterior)
  --eu e-mail           conta só commits desse e-mail (pode repetir). Padrão: os e-mails do seu
                        git config, global e de cada repositório
  --nome "Ana"          nome que aparece no cartão (padrão: o do seu git config)
  --profundidade 5      quantas pastas descer procurando repositórios
  --saida arquivo.html  onde gravar a página (padrão: commitei-ANO.html)
  --figurinha arq.json  grava a sua figurinha (só números e nome) para um amigo comparar
  --vs arq.json         adiciona o cartão de versus com a figurinha de um amigo
  --sem-mensagens       não usa texto das suas mensagens (sem palavras e sem cartão de mensagem)
  --sem-abrir           não abre a página no navegador
  --json                imprime as estatísticas em JSON e não gera a página
  --demo                mostra um exemplo com dados inventados
  --ajuda, --versao

Nada sai da sua máquina: não há conta, token nem requisição de rede.`;

function ler(argv) {
  const o = { _: [], eu: [] };
  const valor = (i, nome) => {
    if (i + 1 >= argv.length || argv[i + 1].startsWith('--')) throw new Error(`A opção ${nome} precisa de um valor.`);
    return argv[i + 1];
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const [nome, inline] = a.split(/=(.*)/s);
    const pegar = () => (inline !== undefined ? inline : valor(i++, nome));
    switch (nome) {
      case '--ano': o.ano = Number(pegar()); break;
      case '--eu': o.eu.push(...pegar().split(',')); break;
      case '--nome': o.nome = pegar(); break;
      case '--profundidade': o.profundidade = Number(pegar()); break;
      case '--saida': o.saida = pegar(); break;
      case '--sem-mensagens': o.semMensagens = true; break;
      case '--figurinha': o.figurinha = pegar(); break;
      case '--vs': o.vs = pegar(); break;
      case '--sem-abrir': o.semAbrir = true; break;
      case '--json': o.json = true; break;
      case '--demo': o.demo = true; break;
      case '--ajuda': case '--help': o.ajuda = true; break;
      case '--versao': case '--version': o.versao = true; break;
      default: throw new Error(`Não conheço a opção ${nome}. Use --ajuda.`);
    }
  }
  return o;
}

function anoPadrao() {
  const hoje = new Date();
  return hoje.getMonth() === 0 ? hoje.getFullYear() - 1 : hoje.getFullYear();
}

function abrir(arquivo) {
  const url = pathToFileURL(arquivo).href;
  const [cmd, args] =
    process.platform === 'darwin' ? ['open', [url]]
    : process.platform === 'win32' ? ['cmd', ['/c', 'start', '""', url]]
    : ['xdg-open', [url]];
  try {
    const filho = spawn(cmd, args, { stdio: 'ignore', detached: true });
    filho.on('error', () => {});
    filho.unref();
  } catch { /* sem navegador: o caminho já foi impresso */ }
}

export async function main(argv, { saida = process.stdout, erro = process.stderr } = {}) {
  let o;
  try {
    o = ler(argv);
  } catch (e) {
    erro.write(`erro: ${e.message}\n`);
    return 2;
  }
  const falar = (t) => erro.write(`${t}\n`);
  if (o.ajuda) { saida.write(`${AJUDA}\n`); return 0; }
  if (o.versao) {
    saida.write(`${JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).version}\n`);
    return 0;
  }

  const ano = o.ano ?? anoPadrao();
  if (!Number.isInteger(ano) || ano < 2005 || ano > 2100) { falar('erro: o ano precisa ser um número como 2026.'); return 2; }

  let commits;
  let nome = o.nome;
  if (o.demo) {
    commits = commitsDeDemonstracao(ano);
    nome ??= 'Ana';
    falar('Mostrando dados inventados, só para você ver como fica.');
  } else {
    const raiz = path.resolve(o._[0] || '.');
    const pastas = await acharRepositorios(raiz, { profundidade: o.profundidade ?? 5 });
    const repos = await agruparRepositorios(pastas);
    if (!repos.length) {
      falar(`Não achei nenhum repositório git em ${raiz}.`);
      falar('Rode dentro da pasta onde ficam os seus projetos, ou passe o caminho: npx commitei ~/projetos');
      return 1;
    }
    const emails = await emailsDoUsuario(repos, o.eu);
    if (!emails.length) {
      falar('Não sei qual é o seu e-mail de commit. Informe com --eu seu@email.com (pode repetir).');
      return 1;
    }
    nome ??= (await nomeDoUsuario()).split(/\s+/)[0] || '';
    falar(`Achei ${repos.length} ${repos.length === 1 ? 'repositório' : 'repositórios'} em ${raiz}${pastas.length > repos.length ? ` (${pastas.length - repos.length} worktrees contadas uma vez)` : ''}.`);
    falar(`Contando commits de: ${emails.join(', ')}`);
    commits = await coletar(repos, { emails, ano });
  }

  const stats = calcular(commits, { ano, nome });
  if (o.semMensagens) { stats.desesperadas = []; stats.palavras = []; }

  if (o.json) { saida.write(`${JSON.stringify(stats, null, 2)}\n`); return 0; }

  if (!stats.total) {
    falar(`Não achei commits seus em ${ano}.`);
    falar('Confira o ano (--ano) e o e-mail (--eu). Commits com outro e-mail não entram na conta.');
    return 1;
  }

  let amigo = null;
  if (o.vs) {
    try {
      amigo = validarResumo(JSON.parse(readFileSync(path.resolve(o.vs), 'utf8')));
    } catch (e) {
      falar(`erro: não consegui ler a figurinha ${o.vs}: ${e instanceof SyntaxError ? 'não é JSON' : e.message}`);
      return 1;
    }
  }
  if (o.figurinha) {
    writeFileSync(path.resolve(o.figurinha), `${JSON.stringify(resumoPublico(stats, nome), null, 2)}\n`);
    falar(`Figurinha gravada em ${path.resolve(o.figurinha)} (só números e nome).`);
  }

  const arquivo = path.resolve(o.saida || `commitei-${ano}.html`);
  writeFileSync(arquivo, montarPagina(stats, { nome, amigo }));
  saida.write(resumoTerminal(stats, { cor: Boolean(saida.isTTY) && !process.env.NO_COLOR }));
  saida.write(`  Página com os cartões: ${arquivo}\n\n`);
  if (!o.semAbrir && process.stdout.isTTY && !process.env.CI) abrir(arquivo);
  return 0;
}
