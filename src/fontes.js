import { readFileSync } from 'node:fs';

// As fontes vão dentro da página (base64): nada é buscado na internet.
export function cssDasFontes() {
  const ler = (nome) => readFileSync(new URL(`./fontes/${nome}`, import.meta.url)).toString('base64');
  const face = (peso, arquivo) =>
    `@font-face{font-family:'Bricolage Grotesque';font-style:normal;font-weight:${peso};font-display:block;src:url(data:font/woff2;base64,${ler(arquivo)}) format('woff2');}`;
  return face(500, 'bricolage-500.woff2') + face(800, 'bricolage-800.woff2');
}
