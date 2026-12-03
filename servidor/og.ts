import { ogPerfil, ogTime, ogVersus } from '../src/core/og';
import { usuarioValido } from '../src/dados/github';
import { lerAno, lerUsuario, obterPerfil } from './comum';
import { svgParaPng } from './png';

// GET /api/og?u=a[&vs=b][&time=a,b,c] → imagem de prévia 1200×630.
export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const ano = lerAno(url);
  try {
    let svg: string;
    const time = (url.searchParams.get('time') || '').split(',').map((u) => usuarioValido(u)).filter((u): u is string => Boolean(u)).slice(0, 5);
    if (time.length >= 2) {
      const membros = [];
      for (const u of time) membros.push(await obterPerfil(u, ano));
      svg = ogTime(membros.map((m) => ({ stats: m.stats, avatar: m.foto })));
    } else {
      const a = lerUsuario(url);
      if (!a) return Response.redirect(new URL('/social.png', url).toString(), 302);
      const da = await obterPerfil(a, ano);
      const b = lerUsuario(url, 'vs');
      if (b) {
        const db = await obterPerfil(b, ano);
        svg = ogVersus({ stats: da.stats, avatar: da.foto }, { stats: db.stats, avatar: db.foto });
      } else {
        svg = ogPerfil({ stats: da.stats, avatar: da.foto });
      }
    }
    return new Response(new Uint8Array(svgParaPng(svg, 1200)), {
      headers: { 'content-type': 'image/png', 'cache-control': 'public, s-maxage=21600, stale-while-revalidate=86400' },
    });
  } catch {
    return Response.redirect(new URL('/social.png', url).toString(), 302);
  }
}
