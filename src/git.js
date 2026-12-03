import { execFile } from 'node:child_process';
import { readdir, realpath } from 'node:fs/promises';
import path from 'node:path';
import { ehGerado, idiomaDe, nomeFinal } from './idiomas.js';

const AMBIENTE = { ...process.env, GIT_TERMINAL_PROMPT: '0', LC_ALL: 'C', GIT_OPTIONAL_LOCKS: '0' };

// Pastas que nunca têm projeto seu dentro.
const IGNORAR = new Set(['node_modules', 'vendor', 'dist', 'build', 'target', 'venv', '__pycache__', 'Library', 'AppData', 'snap', 'Pods']);

export function git(cwd, args) {
  return new Promise((resolve, reject) => {
    execFile('git', ['-C', cwd, ...args], { env: AMBIENTE, maxBuffer: 1 << 30 }, (erro, saida) => {
      if (erro) reject(erro);
      else resolve(saida);
    });
  });
}

async function gitOuVazio(cwd, args) {
  try {
    return (await git(cwd, args)).trim();
  } catch {
    return '';
  }
}

// Procura repositórios a partir de uma pasta. Para de descer ao achar um .git.
export async function acharRepositorios(raiz, { profundidade = 5 } = {}) {
  const achados = [];
  async function caminhar(dir, nivel) {
    let entradas;
    try {
      entradas = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    if (entradas.some((e) => e.name === '.git')) {
      achados.push(dir);
      return;
    }
    if (nivel >= profundidade) return;
    for (const e of entradas) {
      if (!e.isDirectory()) continue;
      if (e.name.startsWith('.') || IGNORAR.has(e.name)) continue;
      await caminhar(path.join(dir, e.name), nivel + 1);
    }
  }
  await caminhar(path.resolve(raiz), 0);
  return achados;
}

// Várias pastas podem ser o mesmo repositório (worktrees). Conta cada um uma vez.
export async function agruparRepositorios(pastas) {
  const grupos = new Map();
  for (const pasta of pastas) {
    let comum = await gitOuVazio(pasta, ['rev-parse', '--path-format=absolute', '--git-common-dir']);
    if (!comum) continue;
    try {
      comum = await realpath(comum);
    } catch {
      /* mantém o caminho como veio */
    }
    if (grupos.has(comum)) {
      grupos.get(comum).pastas.push(pasta);
      continue;
    }
    const base = path.basename(comum) === '.git' ? path.dirname(comum) : comum.replace(/\.git$/, '');
    grupos.set(comum, { comum, pasta, pastas: [pasta], nome: path.basename(base) });
  }
  return [...grupos.values()];
}

export async function emailsDoUsuario(repos, extras = []) {
  const informados = extras.map((e) => e.trim().toLowerCase()).filter(Boolean);
  if (informados.length) return [...new Set(informados)]; // quem informa, manda
  const emails = new Set();
  const global = await gitOuVazio(process.cwd(), ['config', '--global', 'user.email']);
  if (global) emails.add(global.toLowerCase());
  for (const r of repos) {
    const local = await gitOuVazio(r.pasta, ['config', 'user.email']);
    if (local) emails.add(local.toLowerCase());
  }
  return [...emails];
}

export async function nomeDoUsuario() {
  return gitOuVazio(process.cwd(), ['config', '--global', 'user.name']);
}

// Lê os commits de um repositório. Só branches e remotos: o stash não conta.
export async function lerCommits(repo, { emails, ano }) {
  const args = [
    'log', '--branches', '--remotes', '--no-merges', '--numstat', '-F', '-i',
    `--since=${ano - 1}-12-29`, `--until=${ano + 1}-01-03`,
    '--format=@@%H%x1f%aI%x1f%s',
  ];
  for (const e of emails) args.push(`--author=${e}`);
  let saida;
  try {
    saida = await git(repo.pasta, args);
  } catch {
    return [];
  }

  const commits = [];
  let atual = null;
  for (const linha of saida.split('\n')) {
    if (linha.startsWith('@@')) {
      const [hash, iso, ...resto] = linha.slice(2).split('\x1f');
      atual = {
        hash, iso, relogio: iso.slice(0, 19), data: iso.slice(0, 10),
        hora: Number(iso.slice(11, 13)), minuto: Number(iso.slice(14, 16)),
        msg: resto.join('\x1f'), add: 0, del: 0, idiomas: {}, repo: repo.nome,
      };
      commits.push(atual);
      continue;
    }
    if (!atual || !linha) continue;
    const [a, d, ...caminho] = linha.split('\t');
    if (a === '-' || d === '-') continue; // binário
    const arquivo = nomeFinal(caminho.join('\t'));
    if (ehGerado(arquivo)) continue;
    const add = Number(a);
    const del = Number(d);
    if (!Number.isFinite(add) || !Number.isFinite(del)) continue;
    atual.add += add;
    atual.del += del;
    const idioma = idiomaDe(arquivo);
    if (idioma) atual.idiomas[idioma] = (atual.idiomas[idioma] || 0) + add + del;
  }
  return commits.filter((c) => c.data.startsWith(`${ano}-`));
}

// Junta os repositórios, sem repetir o mesmo commit (clones do mesmo projeto).
export async function coletar(repos, { emails, ano }) {
  const porHash = new Map();
  for (const r of repos) {
    for (const c of await lerCommits(r, { emails, ano })) {
      if (!porHash.has(c.hash)) porHash.set(c.hash, c);
    }
  }
  return [...porHash.values()].sort((x, y) => (x.relogio < y.relogio ? -1 : x.relogio > y.relogio ? 1 : 0));
}
