import { SITE } from './comum';

// GET /api/entrar?code=...&state=... → o GitHub volta para cá depois da autorização.
// Troca o código por um token e devolve a pessoa ao site com o token no fragmento (#),
// que o navegador não envia a servidor nenhum. O token nunca é guardado aqui.
function voltar(parametros: Record<string, string>): Response {
  const fragmento = new URLSearchParams(parametros).toString();
  return new Response(null, {
    status: 302,
    headers: {
      location: `${SITE}#${fragmento}`,
      'cache-control': 'no-store',
      'set-cookie': 'commitei_estado=; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=0',
    },
  });
}

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const cookie = /(?:^|;\s*)commitei_estado=([^;]+)/.exec(req.headers.get('cookie') || '')?.[1];
  const estado = url.searchParams.get('state');
  const codigo = url.searchParams.get('code');
  if (url.searchParams.get('error') === 'access_denied') return voltar({ login_erro: 'negado' });
  if (!cookie || !estado || cookie !== estado || !codigo) return voltar({ login_erro: 'invalido' });
  try {
    const r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        client_id: process.env.GITHUB_CLIENT_ID,
        client_secret: process.env.GITHUB_CLIENT_SECRET,
        code: codigo,
      }),
    });
    const dados = (await r.json()) as { access_token?: string };
    if (!dados.access_token) return voltar({ login_erro: 'recusado' });
    return voltar({ login_token: dados.access_token });
  } catch {
    return voltar({ login_erro: 'rede' });
  }
}
