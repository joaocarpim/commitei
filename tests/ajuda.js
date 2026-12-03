import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

export function pastaTemporaria() {
  return mkdtempSync(path.join(tmpdir(), 'commitei-'));
}

export function git(cwd, ...args) {
  return execFileSync('git', ['-C', cwd, ...args], {
    encoding: 'utf8',
    env: { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null' },
  });
}

export function criarRepo(pasta, email = 'eu@exemplo.com') {
  mkdirSync(pasta, { recursive: true });
  git(pasta, 'init', '-q', '-b', 'main');
  git(pasta, 'config', 'user.email', email);
  git(pasta, 'config', 'user.name', 'Eu');
  git(pasta, 'config', 'commit.gpgsign', 'false');
  return pasta;
}

// Faz um commit com data e autor definidos. `arquivos` é { caminho: conteudo }.
export function commitar(pasta, { data, msg, arquivos = {}, email = 'eu@exemplo.com', extra = [] }) {
  const n = Object.keys(arquivos).length ? arquivos : { [`f-${Math.random().toString(36).slice(2)}.txt`]: 'x\n' };
  for (const [caminho, conteudo] of Object.entries(n)) {
    const destino = path.join(pasta, caminho);
    mkdirSync(path.dirname(destino), { recursive: true });
    writeFileSync(destino, conteudo);
  }
  git(pasta, 'add', '-A');
  execFileSync('git', ['-C', pasta, 'commit', '-q', '-m', msg, ...extra, `--author=Eu <${email}>`], {
    env: {
      ...process.env,
      GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null',
      GIT_AUTHOR_DATE: data, GIT_COMMITTER_DATE: data,
      GIT_COMMITTER_NAME: 'Eu', GIT_COMMITTER_EMAIL: email,
    },
  });
}
