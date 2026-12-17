import { credenciais, revogar } from './comum';

// POST /api/sair (corpo: o token em texto puro) → pede ao GitHub para invalidar o token na hora.
// Corpo em text/plain para o navegador não precisar de pré-consulta (CORS simples). Também recebe sendBeacon.
const cors = { 'access-control-allow-origin': '*', 'cache-control': 'no-store' };

export async function POST(req: Request): Promise<Response> {
  if (!credenciais('app') && !credenciais('amplo')) return new Response('sem-login', { status: 503, headers: cors });
  const ok = await revogar((await req.text()).trim());
  return new Response(ok ? 'ok' : 'falhou', { status: ok ? 200 : 502, headers: cors });
}
