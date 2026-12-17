import { ehGerado, idiomaDe, nomeFinal } from './idiomas';
import type { Commit } from './tipos';

// Modo local: lê o arquivo que o comando do commitei gera a partir dos repositórios clonados
// no computador da pessoa. Nada disso sai do navegador.
//
// Formato, uma linha por item:
//   ##repo<TAB>caminho/do/repositorio
//   ##c<TAB>hash<TAB>data ISO do autor<TAB>e-mail do autor
//   adições<TAB>remoções<TAB>caminho/do/arquivo   (numstat, zero ou mais por commit)
// O comando não pede a mensagem dos commits, então ela nunca chega aqui.

export interface ResultadoLocal {
  /** Commits por e-mail de autor, já sem repetição. */
  porEmail: Map<string, Commit[]>;
  /** Quantos repositórios apareceram no arquivo. */
  repositorios: number;
}

const ISO = /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2}):(\d{2})/;

export function lerArquivoLocal(texto: string, ano: number): ResultadoLocal {
  const porEmail = new Map<string, Commit[]>();
  const vistos = new Set<string>();
  // Repositórios viram "privado-N": o caminho da pasta pode ter nome de cliente ou empresa.
  const apelidos = new Map<string, string>();
  let repo = 'privado-1';
  let atual: Commit | null = null;

  const fechar = (): void => {
    if (!atual) return;
    if (!vistos.has(atual.hash)) {
      vistos.add(atual.hash);
      const email = (atual as Commit & { email?: string }).email || '';
      delete (atual as Commit & { email?: string }).email;
      const lista = porEmail.get(email) ?? [];
      lista.push(atual);
      porEmail.set(email, lista);
    }
    atual = null;
  };

  for (const bruta of texto.replace(/^\uFEFF/, '').split(/\r?\n/)) {
    const linha = bruta.trimEnd();
    if (!linha) continue;
    if (linha.startsWith('##repo\t')) {
      fechar();
      const caminho = linha.slice(7).trim().toLowerCase();
      if (!apelidos.has(caminho)) apelidos.set(caminho, `privado-${apelidos.size + 1}`);
      repo = apelidos.get(caminho)!;
      continue;
    }
    if (linha.startsWith('##c\t')) {
      fechar();
      const [, hash = '', data = '', email = ''] = linha.split('\t');
      const m = ISO.exec(data);
      if (!/^[0-9a-f]{7,64}$/i.test(hash) || !m || Number(m[1].slice(0, 4)) !== ano) continue;
      atual = Object.assign(
        { hash: hash.toLowerCase(), relogio: `${m[1]}T${m[2]}:${m[3]}:${m[4]}`, data: m[1], hora: Number(m[2]), minuto: Number(m[3]), msg: '', add: 0, del: 0, idiomas: {}, repo },
        { email: email.trim().toLowerCase() },
      );
      continue;
    }
    if (!atual) continue;
    const [a, d, ...resto] = linha.split('\t');
    const caminho = nomeFinal(resto.join('\t'));
    if (!caminho || ehGerado(caminho)) continue;
    // Arquivos binários vêm como "-": contam como arquivo mexido, mas sem linhas.
    const add = a === '-' ? 0 : Number(a) || 0;
    const del = d === '-' ? 0 : Number(d) || 0;
    atual.add += add;
    atual.del += del;
    const idioma = idiomaDe(caminho);
    if (idioma) atual.idiomas[idioma] = (atual.idiomas[idioma] || 0) + add + del;
  }
  fechar();
  return { porEmail, repositorios: apelidos.size };
}

// E-mails do arquivo, do que tem mais commits para o que tem menos.
export function emailsPorQuantidade(r: ResultadoLocal): { email: string; commits: number }[] {
  return [...r.porEmail.entries()].map(([email, l]) => ({ email, commits: l.length })).sort((x, y) => y.commits - x.commits);
}

// Junta os commits dos e-mails escolhidos, em ordem de data.
export function commitsDe(r: ResultadoLocal, emails: string[]): Commit[] {
  return emails.flatMap((e) => r.porEmail.get(e) ?? []).sort((a, b) => (a.relogio < b.relogio ? -1 : 1));
}

// Comandos que geram o arquivo, para colar no terminal dentro da pasta onde ficam os repositórios.
export function comandoBash(ano: number): string {
  return `find . -maxdepth 4 -name .git -type d -prune 2>/dev/null | while read g; do r=$(dirname "$g"); printf '##repo\\t%s\\n' "$r"; git -C "$r" log --all --no-merges --since=${ano}-01-01 --until=${ano + 1}-01-01 --pretty=format:'##c%x09%H%x09%aI%x09%ae' --numstat; echo; done > commitei-${ano}.txt`;
}

export function comandoPowerShell(ano: number): string {
  return `Get-ChildItem -Recurse -Depth 3 -Directory -Force -Filter .git -ErrorAction SilentlyContinue | ForEach-Object { $r = $_.Parent.FullName; "##repo\`t$r"; git -C $r log --all --no-merges --since=${ano}-01-01 --until=${ano + 1}-01-01 --pretty=format:"##c%x09%H%x09%aI%x09%ae" --numstat; "" } | Out-File -Encoding utf8 commitei-${ano}.txt`;
}
