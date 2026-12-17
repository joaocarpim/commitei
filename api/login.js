// Gerado por servidor/empacotar.mjs. Não edite: altere servidor/ e rode npm run api.

// src/core/stats.ts
var IGNORADAS = new Set("the and for with from into this that merge branch pull request para com uma uns umas nos nas das dos que n\xE3o por mais sem como seu sua ser foi s\xE3o tem mas tamb\xE9m isso esse essa este esta aqui ainda quando onde pra pro num numa ele ela eles elas voc\xEA nosso nossa est\xE1 est\xE3o".split(" "));

// servidor/comum.ts
var SITE = process.env.COMMITEI_SITE_URL || "https://joaocarpim.github.io/commitei/";
var REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
var REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
var temRedis = Boolean(REDIS_URL && REDIS_TOKEN);
var SEIS_HORAS = 6 * 3600 * 1e3;
function credenciais(modo) {
  const id = modo === "amplo" ? process.env.GITHUB_OAUTH_CLIENT_ID : process.env.GITHUB_CLIENT_ID;
  const segredo = modo === "amplo" ? process.env.GITHUB_OAUTH_CLIENT_SECRET : process.env.GITHUB_CLIENT_SECRET;
  return id && segredo ? { id, segredo } : null;
}
var TRINTA_DIAS = 30 * 24 * 3600;

// servidor/login.ts
var CODIGO = /^[a-z0-9]{10}$/;
async function GET(req) {
  const params = new URL(req.url).searchParams;
  const amplo = params.get("modo") === "amplo";
  const c = credenciais(amplo ? "amplo" : "app");
  if (!c) {
    return new Response(amplo ? "O modo amplo ainda n\xE3o est\xE1 configurado neste servidor." : "Login com GitHub ainda n\xE3o configurado neste servidor.", { status: 503 });
  }
  const pedido = params.get("convite") || "";
  const convite = CODIGO.test(pedido) ? pedido : "";
  const slug = process.env.GITHUB_APP_SLUG || "";
  const estado = crypto.randomUUID();
  const retorno = new URL("/api/entrar", req.url).toString();
  let destino;
  if (!amplo && params.get("instalar") === "1" && /^[\w-]{1,80}$/.test(slug)) {
    destino = new URL(`https://github.com/apps/${slug}/installations/select_target`);
    destino.searchParams.set("state", estado);
  } else {
    destino = new URL("https://github.com/login/oauth/authorize");
    destino.searchParams.set("client_id", c.id);
    destino.searchParams.set("state", estado);
    destino.searchParams.set("allow_signup", "false");
    destino.searchParams.set("redirect_uri", retorno);
    if (amplo) destino.searchParams.set("scope", "repo");
  }
  const h = new Headers({ location: destino.toString(), "cache-control": "no-store" });
  h.append("set-cookie", `commitei_estado=${estado}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=600`);
  h.append("set-cookie", `commitei_convite=${convite}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=${convite ? 600 : 0}`);
  h.append("set-cookie", `commitei_modo=${amplo ? "amplo" : "app"}; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=600`);
  return new Response(null, { status: 302, headers: h });
}
export {
  GET
};
