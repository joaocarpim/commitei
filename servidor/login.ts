import { credenciais } from './comum';

// GET /api/login[?convite=codigo][&instalar=1][&modo=amplo] → manda a pessoa para o GitHub.
// Padrão: GitHub App só de leitura (Contents e Metadata: read-only). Variáveis: GITHUB_CLIENT_ID,
// GITHUB_CLIENT_SECRET e GITHUB_APP_SLUG (o nome do app na URL github.com/apps/<slug>).
// instalar=1: abre a escolha de conta ou organização onde instalar o app.
// modo=amplo: OAuth App com escopo repo (GITHUB_OAUTH_CLIENT_ID e GITHUB_OAUTH_CLIENT_SECRET), para
// quem precisa de repositórios de uma organização que ainda não instalou o app. Dá leitura e escrita,
// por isso o site avisa antes e desfaz a autorização no fim da análise.
const CODIGO = /^[a-z0-9]{10}$/;

export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const amplo = params.get('modo') === 'amplo';
  const c = credenciais(amplo ? 'amplo' : 'app');
  if (!c) {
    return new Response(amplo ? 'O modo amplo ainda não está configurado neste servidor.' : 'Login com GitHub ainda não configurado neste servidor.', { status: 503 });
  }
  const pedido = params.get('convite') || '';
  const convite = CODIGO.test(pedido) ? pedido : '';
  const slug = process.env.GITHUB_APP_SLUG || '';
  const estado = crypto.randomUUID();
  const retorno = new URL('/api/entrar', req.url).toString();
  let destino: URL;
  if (!amplo && params.get('instalar') === '1' && /^[\w-]{1,80}$/.test(slug)) {
    // select_target: o GitHub mostra a lista de contas (a sua e as organizações) para escolher onde instalar.
    destino = new URL(`https://github.com/apps/${slug}/installations/select_target`);
    destino.searchParams.set('state', estado);
  } else {
    destino = new URL('https://github.com/login/oauth/authorize');
    destino.searchParams.set('client_id', c.id);
    destino.searchParams.set('state', estado);
    destino.searchParams.set('allow_signup', 'false');
    destino.searchParams.set('redirect_uri', retorno);
    // GitHub App não usa "scope". No modo amplo, repo é o único escopo que enxerga commits privados.
    if (amplo) destino.searchParams.set('scope', 'repo');
  }
  const h = new Headers({ location: destino.toString(), 'cache-control': 'no-store' });
  h.append('set-cookie', `commitei_estado=${estado}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=600`);
  h.append('set-cookie', `commitei_convite=${convite}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=${convite ? 600 : 0}`);
  h.append('set-cookie', `commitei_modo=${amplo ? 'amplo' : 'app'}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=600`);
  return new Response(null, { status: 302, headers: h });
}
