// Gerado por servidor/empacotar.mjs. Não edite: altere servidor/ e rode npm run api.

// servidor/login.ts
async function GET(req) {
  const id = process.env.GITHUB_CLIENT_ID;
  if (!id || !process.env.GITHUB_CLIENT_SECRET) {
    return new Response("Login com GitHub ainda n\xE3o configurado neste servidor.", { status: 503 });
  }
  const estado = crypto.randomUUID();
  const destino = new URL("https://github.com/login/oauth/authorize");
  destino.searchParams.set("client_id", id);
  destino.searchParams.set("scope", "repo");
  destino.searchParams.set("state", estado);
  destino.searchParams.set("allow_signup", "false");
  destino.searchParams.set("redirect_uri", new URL("/api/entrar", req.url).toString());
  return new Response(null, {
    status: 302,
    headers: {
      location: destino.toString(),
      "set-cookie": `commitei_estado=${estado}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=600`,
      "cache-control": "no-store"
    }
  });
}
export {
  GET
};
