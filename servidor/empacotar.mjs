// Empacota cada função de servidor/ em api/*.js (o que a Vercel publica).
import { build } from 'esbuild';
const funcoes = ['perfil', 'og', 'selo', 'compartilhar', 'login', 'entrar', 'sair', 'convite', 'publicar'];
await build({
  entryPoints: funcoes.map((f) => `servidor/${f}.ts`),
  outdir: 'api',
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node20',
  external: ['@resvg/resvg-js'],
  banner: { js: '// Gerado por servidor/empacotar.mjs. Não edite: altere servidor/ e rode npm run api.' },
  logLevel: 'warning',
});
console.log(`api/: ${funcoes.map((f) => `${f}.js`).join(', ')}`);
