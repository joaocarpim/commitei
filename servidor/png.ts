import { Resvg } from '@resvg/resvg-js';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fontes');

export function svgParaPng(svg: string, largura: number): Buffer {
  const resvg = new Resvg(svg, {
    fitTo: { mode: 'width', value: largura },
    font: {
      fontFiles: [path.join(pasta, 'bricolage-500.ttf'), path.join(pasta, 'bricolage-800.ttf')],
      loadSystemFonts: false,
      defaultFontFamily: 'Bricolage Grotesque',
    },
  });
  return resvg.render().asPng();
}
