import fonte500 from '../fontes/bricolage-500.woff2?inline';
import fonte800 from '../fontes/bricolage-800.woff2?inline';

// Para virar PNG, o SVG precisa carregar a fonte dentro dele.
const FONTES_CSS =
  `@font-face{font-family:'Bricolage Grotesque';font-weight:500;src:url(${fonte500}) format('woff2');}` +
  `@font-face{font-family:'Bricolage Grotesque';font-weight:800;src:url(${fonte800}) format('woff2');}`;

export function svgComFonte(svg: string): string {
  return svg.replace('<defs></defs>', `<defs><style>${FONTES_CSS}</style></defs>`);
}

export function paraPng(svg: string): Promise<Blob> {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(new Blob([svgComFonte(svg)], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1080;
      canvas.height = 1350;
      const g = canvas.getContext('2d');
      if (!g) { erro(new Error('Não consegui gerar a imagem.')); return; }
      g.drawImage(img, 0, 0, 1080, 1350);
      // O primeiro desenho pode sair com a fonte reserva: espera e desenha de novo.
      setTimeout(() => {
        g.clearRect(0, 0, 1080, 1350);
        g.drawImage(img, 0, 0, 1080, 1350);
        canvas.toBlob((blob) => {
          URL.revokeObjectURL(url);
          if (blob) ok(blob);
          else erro(new Error('Não consegui gerar a imagem.'));
        }, 'image/png');
      }, 80);
    };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não consegui gerar a imagem.')); };
    img.src = url;
  });
}

export function baixarBlob(blob: Blob, nome: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export async function copiarPng(svg: string): Promise<void> {
  await navigator.clipboard.write([new ClipboardItem({ 'image/png': paraPng(svg) })]);
}
