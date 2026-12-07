// Gerado por servidor/empacotar.mjs. Não edite: altere servidor/ e rode npm run api.

// servidor/login.ts
var CODIGO = /^[a-z0-9]{10}$/;
async function GET(req) {
  const id = process.env.GITHUB_CLIENT_ID;
  if (!id || !process.env.GITHUB_CLIENT_SECRET) {
    return new Response("Login com GitHub ainda n\xE3o configurado neste servidor.", { status: 503 });
  }
  const pedido = new URL(req.url).searchParams.get("convite") || "";
  const convite = CODIGO.test(pedido) ? pedido : "";
  const estado = crypto.randomUUID();
  const destino = new URL("https://github.com/login/oauth/authorize");
  destino.searchParams.set("client_id", id);
  destino.searchParams.set("scope", "repo");
  destino.searchParams.set("state", estado);
  destino.searchParams.set("allow_signup", "false");
  destino.searchParams.set("redirect_uri", new URL("/api/entrar", req.url).toString());
  const h = new Headers({ location: destino.toString(), "cache-control": "no-store" });
  h.append("set-cookie", `commitei_estado=${estado}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=600`);
  h.append("set-cookie", `commitei_convite=${convite}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=${convite ? 600 : 0}`);
  return new Response(null, { status: 302, headers: h });
}
export {
  GET
};
