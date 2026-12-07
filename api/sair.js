// Gerado por servidor/empacotar.mjs. Não edite: altere servidor/ e rode npm run api.

// servidor/sair.ts
var cors = { "access-control-allow-origin": "*", "cache-control": "no-store" };
async function POST(req) {
  const id = process.env.GITHUB_CLIENT_ID;
  const segredo = process.env.GITHUB_CLIENT_SECRET;
  const token = (await req.text()).trim();
  if (!id || !segredo) return new Response("sem-login", { status: 503, headers: cors });
  if (!/^[\w-]{20,255}$/.test(token)) return new Response("token-invalido", { status: 400, headers: cors });
  try {
    const r = await fetch(`https://api.github.com/applications/${id}/token`, {
      method: "DELETE",
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Basic ${btoa(`${id}:${segredo}`)}`,
        "content-type": "application/json"
      },
      body: JSON.stringify({ access_token: token })
    });
    const ok = r.status === 204 || r.status === 404;
    return new Response(ok ? "ok" : "falhou", { status: ok ? 200 : 502, headers: cors });
  } catch {
    return new Response("falhou", { status: 502, headers: cors });
  }
}
export {
  POST
};
