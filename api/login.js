// Gerado por servidor/empacotar.mjs. Não edite: altere servidor/ e rode npm run api.

// servidor/login.ts
var CODIGO = /^[a-z0-9]{10}$/;
async function GET(req) {
  const id = process.env.GITHUB_CLIENT_ID;
  if (!id || !process.env.GITHUB_CLIENT_SECRET) {
    return new Response("Login com GitHub ainda n\xE3o configurado neste servidor.", { status: 503 });
  }
  const params = new URL(req.url).searchParams;
  const pedido = params.get("convite") || "";
  const slug = process.env.GITHUB_APP_SLUG || "";
  const convite = CODIGO.test(pedido) ? pedido : "";
  const estado = crypto.randomUUID();
  let destino;
  if (params.get("instalar") === "1" && /^[\w-]{1,80}$/.test(slug)) {
    destino = new URL(`https://github.com/apps/${slug}/installations/select_target`);
    destino.searchParams.set("state", estado);
  } else {
    destino = new URL("https://github.com/login/oauth/authorize");
    destino.searchParams.set("client_id", id);
    destino.searchParams.set("state", estado);
    destino.searchParams.set("allow_signup", "false");
    destino.searchParams.set("redirect_uri", new URL("/api/entrar", req.url).toString());
  }
  const h = new Headers({ location: destino.toString(), "cache-control": "no-store" });
  h.append("set-cookie", `commitei_estado=${estado}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=600`);
  h.append("set-cookie", `commitei_convite=${convite}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=${convite ? 600 : 0}`);
  return new Response(null, { status: 302, headers: h });
}
export {
  GET
};
