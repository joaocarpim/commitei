import { esc } from '../src/core/render';
import { nivel } from '../src/core/nivel';
import { usuarioValido } from '../src/dados/github';
import { SITE, lerAno, lerUsuario, obterPerfil } from './comum';

// GET /u/:usuario, /vs/:a/:b e /time/:a,:b → página com a prévia certa, que leva ao site.
export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const ano = lerAno(url);
  const a = lerUsuario(url);
  const b = lerUsuario(url, 'vs');
  const time = (url.searchParams.get('time') || '').split(',').map((u) => usuarioValido(u)).filter((u): u is string => Boolean(u)).slice(0, 5);
  const destino = new URL(SITE);
  const og = new URL('/api/og', url);
  let titulo = `commitei: o Wrapped do seu ano de código`;
  let descricao = 'Seu ano em cartões, com trilha musical feita com os seus commits e versus com os amigos.';
  try {
    if (time.length >= 2) {
      destino.searchParams.set('time', time.join(','));
      og.searchParams.set('time', time.join(','));
      titulo = `Ranking do time: ${time.map((u) => `@${u}`).join(', ')}`;
      descricao = 'Quem é o MVP do time? Veja o pódio no commitei.';
    } else if (a) {
      destino.searchParams.set('u', a);
      og.searchParams.set('u', a);
      const da = await obterPerfil(a, ano);
      if (b) {
        destino.searchParams.set('vs', b);
        og.searchParams.set('vs', b);
        titulo = `@${da.perfil.usuario} vs @${b} em ${ano}`;
        descricao = 'Quem levou o ano? Abra o versus no commitei.';
      } else {
        const n = nivel(da.stats);
        titulo = `${da.perfil.usuario} em ${ano}: ${da.stats.total} commits, ${da.stats.persona.titulo}`;
        descricao = `${n.titulo}, ${da.stats.dias} dias ativos e ${da.stats.sequencia.dias} dias seguidos. Veja o seu também.`;
      }
    }
  } catch {
    /* sem dados: fica a prévia padrão */
  }
  og.searchParams.set('ano', String(ano));
  const html = `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<meta property="og:type" content="website"><meta property="og:title" content="${esc(titulo)}"><meta property="og:description" content="${esc(descricao)}">
<meta property="og:image" content="${esc(og.toString())}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:url" content="${esc(url.toString())}"><meta name="twitter:card" content="summary_large_image">
<meta http-equiv="refresh" content="0;url=${esc(destino.toString())}">
<link rel="canonical" href="${esc(destino.toString())}">
</head><body><p><a href="${esc(destino.toString())}">Abrir no commitei</a></p>
<script>location.replace(${JSON.stringify(destino.toString()).replace(/</g, '\\u003c')})</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
