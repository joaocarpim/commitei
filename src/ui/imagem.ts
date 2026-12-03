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

// Carrega um cartão como imagem (com a fonte embutida) para desenhar em canvas.
export function svgParaImagem(svg: string): Promise<HTMLImageElement> {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(new Blob([svgComFonte(svg)], { type: 'image/svg+xml;charset=utf-8' }));
    const img = new Image();
    img.onload = () => { setTimeout(() => ok(img), 60); };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('Não consegui preparar o cartão.')); };
    img.src = url;
  });
}

// Baixa a foto do GitHub como data URL, para entrar no SVG e no PNG sem depender da rede.
export async function fotoComoDataUrl(url: string, sinal?: AbortSignal): Promise<string | null> {
  try {
    const r = await fetch(url, { signal: sinal, mode: 'cors' });
    if (!r.ok) return null;
    const blob = await r.blob();
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(blob.type)) return null;
    return await new Promise((ok) => {
      const leitor = new FileReader();
      leitor.onload = () => ok(typeof leitor.result === 'string' ? leitor.result : null);
      leitor.onerror = () => ok(null);
      leitor.readAsDataURL(blob);
    });
  } catch {
    return null;
  }
}

export function imagemDe(dataUrl: string | null): Promise<HTMLImageElement | null> {
  if (!dataUrl) return Promise.resolve(null);
  return new Promise((ok) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ok(null);
    img.src = dataUrl;
  });
}
