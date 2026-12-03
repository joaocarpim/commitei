// Descobre a linguagem pelo nome do arquivo e ignora o que é gerado.

const EXT: Record<string, string> = {
  js: 'JavaScript', jsx: 'JavaScript', mjs: 'JavaScript', cjs: 'JavaScript',
  ts: 'TypeScript', tsx: 'TypeScript',
  py: 'Python', php: 'PHP', java: 'Java', kt: 'Kotlin', kts: 'Kotlin', swift: 'Swift',
  go: 'Go', rs: 'Rust', rb: 'Ruby', cs: 'C#', c: 'C', h: 'C', cpp: 'C++', cc: 'C++', hpp: 'C++',
  sql: 'SQL', html: 'HTML', htm: 'HTML', css: 'CSS', scss: 'CSS', sass: 'CSS', less: 'CSS',
  vue: 'Vue', svelte: 'Svelte', dart: 'Dart', sh: 'Shell', bash: 'Shell', zsh: 'Shell',
  tf: 'Terraform', lua: 'Lua', ex: 'Elixir', exs: 'Elixir', scala: 'Scala', r: 'R', m: 'Objective-C',
  blade: 'PHP', twig: 'Twig', ejs: 'HTML', hbs: 'HTML',
};

const POR_NOME: Record<string, string> = { dockerfile: 'Docker', makefile: 'Make' };

// Arquivos que não foram escritos por uma pessoa.
const GERADO = [
  /(^|\/)(node_modules|vendor|dist|build|\.next|\.nuxt|coverage|__pycache__|\.gradle|Pods)\//,
  /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|composer\.lock|Gemfile\.lock|poetry\.lock|Cargo\.lock|go\.sum|bun\.lockb|pubspec\.lock)$/,
  /\.min\.(js|css)$/,
  /\.(map|snap|lock|svg|png|jpg|jpeg|gif|ico|woff2?|ttf|eot|pdf|zip)$/i,
];

export function ehGerado(caminho: string): boolean {
  return GERADO.some((re) => re.test(caminho));
}

// Remove o formato de renomeação do numstat: "src/{a => b}/x.js" e "a.js => b.js".
export function nomeFinal(caminho: string): string {
  return caminho
    .replace(/\{([^{}]*) => ([^{}]*)\}/g, '$2')
    .replace(/^.* => /, '')
    .replace(/\/\//g, '/');
}

export function idiomaDe(caminho: string): string | null {
  const base = (caminho.split('/').pop() ?? '').toLowerCase();
  if (POR_NOME[base]) return POR_NOME[base];
  const i = base.lastIndexOf('.');
  if (i < 0) return null;
  return EXT[base.slice(i + 1)] || null;
}
