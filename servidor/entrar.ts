import { SITE, credenciais } from './comum';

// GET /api/entrar?code=...&state=... → o GitHub volta para cá depois da autorização.
// Troca o código por um token e devolve a pessoa ao site com o token no fragmento (#),
// que o navegador não envia a servidor nenhum. O token nunca é guardado aqui.
function voltar(parametros: Record<string, string>, convite = ''): Response {
  if (convite) parametros.convite = convite;
  const fragmento = new URLSearchParams(parametros).toString();
  const h = new Headers({ location: `${SITE}#${fragmento}`, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  h.append('set-cookie', 'commitei_estado=; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=0');
  h.append('set-cookie', 'commitei_convite=; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=0');
  h.append('set-cookie', 'commitei_modo=; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=0');
  return new Response(null, { status: 302, headers: h });
}

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const cookies = req.headers.get('cookie') || '';
  const cookie = /(?:^|;\s*)commitei_estado=([^;]+)/.exec(cookies)?.[1];
  const convite = /(?:^|;\s*)commitei_convite=([a-z0-9]{10})(?:;|$)/.exec(cookies)?.[1] || '';
  const modo = /(?:^|;\s*)commitei_modo=amplo(?:;|$)/.test(cookies) ? 'amplo' : 'app';
  const estado = url.searchParams.get('state');
  const codigo = url.searchParams.get('code');
  if (url.searchParams.get('error') === 'access_denied') return voltar({ login_erro: 'negado' }, convite);
  if (!cookie || !estado || cookie !== estado || !codigo) return voltar({ login_erro: 'invalido' }, convite);
  try {
    const r = await fetch('https://github.com/login/oauth/access_token', {
      method: 'POST',
      headers: { accept: 'application/json', 'content-type': 'application/json' },
      body: JSON.stringify({
        client_id: credenciais(modo)?.id,
        client_secret: credenciais(modo)?.segredo,
        code: codigo,
      }),
    });
    const dados = (await r.json()) as { access_token?: string };
    if (!dados.access_token) return voltar({ login_erro: 'recusado' }, convite);
    return voltar({ login_token: dados.access_token, login_modo: modo }, convite);
  } catch {
    return voltar({ login_erro: 'rede' }, convite);
  }
}
