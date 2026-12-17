// GET /api/login[?convite=codigo][&instalar=1] → manda a pessoa para o GitHub.
// Usa um GitHub App só de leitura (Contents e Metadata: read-only). Variáveis: GITHUB_CLIENT_ID,
// GITHUB_CLIENT_SECRET e GITHUB_APP_SLUG (o nome do app na URL github.com/apps/<slug>).
// Com instalar=1, abre a tela onde a pessoa escolhe quais repositórios o app pode ler; o GitHub
// pede a autorização no mesmo fluxo e volta para /api/entrar.
const CODIGO = /^[a-z0-9]{10}$/;

export async function GET(req: Request): Promise<Response> {
  const id = process.env.GITHUB_CLIENT_ID;
  if (!id || !process.env.GITHUB_CLIENT_SECRET) {
    return new Response('Login com GitHub ainda não configurado neste servidor.', { status: 503 });
  }
  const params = new URL(req.url).searchParams;
  const pedido = params.get('convite') || '';
  const slug = process.env.GITHUB_APP_SLUG || '';
  const convite = CODIGO.test(pedido) ? pedido : '';
  const estado = crypto.randomUUID();
  let destino: URL;
  if (params.get('instalar') === '1' && /^[\w-]{1,80}$/.test(slug)) {
    // select_target: o GitHub mostra a lista de contas (a sua e as organizações) para escolher onde instalar.
    destino = new URL(`https://github.com/apps/${slug}/installations/select_target`);
    destino.searchParams.set('state', estado);
  } else {
    // GitHub App não usa "scope": o que o token pode fazer é só o que o app pede (leitura).
    destino = new URL('https://github.com/login/oauth/authorize');
    destino.searchParams.set('client_id', id);
    destino.searchParams.set('state', estado);
    destino.searchParams.set('allow_signup', 'false');
    destino.searchParams.set('redirect_uri', new URL('/api/entrar', req.url).toString());
  }
  const h = new Headers({ location: destino.toString(), 'cache-control': 'no-store' });
  h.append('set-cookie', `commitei_estado=${estado}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=600`);
  h.append('set-cookie', `commitei_convite=${convite}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=${convite ? 600 : 0}`);
  return new Response(null, { status: 302, headers: h });
}
