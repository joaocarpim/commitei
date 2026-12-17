import type { Commit } from './tipos';

// Commits de repositórios privados chegam com o repositório como "privado-N".
export const ehPrivado = (c: Pick<Commit, 'repo'>): boolean => c.repo.startsWith('privado-');

// O texto de commits privados nunca entra em cartão: eles contam só nos números.
export function semTextoPrivado(commits: Commit[]): Commit[] {
  return commits.map((c) => (ehPrivado(c) ? { ...c, msg: '' } : c));
}

// Versão leve para convites: sem mensagem e sem hash.
export function commitsLeves(commits: Commit[]): Pick<Commit, 'relogio' | 'add' | 'del' | 'idiomas' | 'repo'>[] {
  return commits.map(({ relogio, add, del, idiomas, repo }) => ({ relogio, add, del, idiomas, repo }));
}
