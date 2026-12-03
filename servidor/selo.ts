import { selo } from '../src/core/og';
import { lerAno, lerUsuario, obterPerfil } from './comum';

// GET /api/selo?u=usuario[&tema=claro] → selo SVG para o README do GitHub.
export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const usuario = lerUsuario(url);
  const cabecalhos = { 'content-type': 'image/svg+xml; charset=utf-8', 'cache-control': 'public, max-age=3600, s-maxage=21600, stale-while-revalidate=86400' };
  if (!usuario) return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>', { status: 400, headers: cabecalhos });
  try {
    const { stats } = await obterPerfil(usuario, lerAno(url));
    return new Response(selo(stats, url.searchParams.get('tema') === 'claro' ? 'claro' : 'escuro'), { headers: cabecalhos });
  } catch {
    return new Response('<svg xmlns="http://www.w3.org/2000/svg" width="495" height="60"><text x="16" y="36" font-family="Arial" font-size="16">commitei: perfil não encontrado</text></svg>', { status: 404, headers: cabecalhos });
  }
}
