import { ehGerado, idiomaDe, nomeFinal } from '../core/idiomas';
import type { Commit } from '../core/tipos';

// Lê a saída do comando que a pessoa roda no próprio terminal. Nada sai do navegador.
// Formato de cada commit: "@@hash␟data ISO␟assunto␟repositório", seguido das linhas do --numstat.

const SEP = '\x1f';

export function comandoUnix(ano: number): string {
  return `for d in $(find . -maxdepth 4 -name .git -prune -exec dirname {} \\;); do git -C "$d" log --branches --remotes --no-merges --numstat --author="$(git config user.email)" --since=${ano}-01-01 --until=${ano + 1}-01-01 --format="@@%H%x1f%aI%x1f%s%x1f$(basename "$(dirname "$(git -C "$d" rev-parse --path-format=absolute --git-common-dir)")")"; done > commitei.txt`;
}

export function comandoWindows(ano: number): string {
  return `Get-ChildItem -Recurse -Depth 4 -Force -Filter .git | ForEach-Object { $r = $_.Parent.FullName; git -C $r log --branches --remotes --no-merges --numstat --author="$(git config user.email)" --since=${ano}-01-01 --until=${ano + 1}-01-01 --format="@@%H%x1f%aI%x1f%s%x1f$(Split-Path -Leaf (Split-Path -Parent (git -C $r rev-parse --path-format=absolute --git-common-dir)))" } | Out-File -Encoding utf8 commitei.txt`;
}

export function lerLog(texto: string, ano: number): Commit[] {
  const porHash = new Map<string, Commit>();
  let atual: Commit | null = null;
  for (const bruta of texto.replace(/^﻿/, '').split(/\r?\n/)) {
    const linha = bruta.replace(/\\x1f/g, SEP);
    if (linha.startsWith('@@')) {
      const partes = linha.slice(2).split(SEP);
      const [hash, iso] = partes;
      if (!hash || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(iso || '')) { atual = null; continue; }
      const repo = partes.length >= 4 ? partes[partes.length - 1] : 'repositório';
      const msg = partes.length >= 4 ? partes.slice(2, -1).join(SEP) : partes.slice(2).join(SEP);
      const relogio = iso.slice(0, 19);
      if (porHash.has(hash)) { atual = null; continue; } // worktree ou clone repetido
      atual = {
        hash, relogio, data: relogio.slice(0, 10), hora: Number(relogio.slice(11, 13)), minuto: Number(relogio.slice(14, 16)),
        msg, add: 0, del: 0, idiomas: {}, repo,
      };
      porHash.set(hash, atual);
      continue;
    }
    if (!atual || !linha.trim()) continue;
    const [a, d, ...caminho] = linha.split('\t');
    if (a === '-' || d === '-' || !caminho.length) continue;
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
  return [...porHash.values()]
    .filter((c) => c.data.startsWith(`${ano}-`))
    .sort((x, y) => (x.relogio < y.relogio ? -1 : x.relogio > y.relogio ? 1 : 0));
}
