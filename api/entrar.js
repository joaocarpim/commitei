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

// servidor/entrar.ts
function voltar(parametros, convite = "") {
  if (convite) parametros.convite = convite;
  const fragmento = new URLSearchParams(parametros).toString();
  const h = new Headers({ location: `${SITE}#${fragmento}`, "cache-control": "no-store", "referrer-policy": "no-referrer" });
  h.append("set-cookie", "commitei_estado=; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=0");
  h.append("set-cookie", "commitei_convite=; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=0");
  h.append("set-cookie", "commitei_modo=; HttpOnly; Secure; SameSite=Lax; Path=/api; Max-Age=0");
  return new Response(null, { status: 302, headers: h });
}
async function GET(req) {
  const url = new URL(req.url);
  const cookies = req.headers.get("cookie") || "";
  const cookie = /(?:^|;\s*)commitei_estado=([^;]+)/.exec(cookies)?.[1];
  const convite = /(?:^|;\s*)commitei_convite=([a-z0-9]{10})(?:;|$)/.exec(cookies)?.[1] || "";
  const modo = /(?:^|;\s*)commitei_modo=amplo(?:;|$)/.test(cookies) ? "amplo" : "app";
  const estado = url.searchParams.get("state");
  const codigo = url.searchParams.get("code");
  if (url.searchParams.get("error") === "access_denied") return voltar({ login_erro: "negado" }, convite);
  if (!cookie || !estado || cookie !== estado || !codigo) return voltar({ login_erro: "invalido" }, convite);
  try {
    const r = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: { accept: "application/json", "content-type": "application/json" },
      body: JSON.stringify({
        client_id: credenciais(modo)?.id,
        client_secret: credenciais(modo)?.segredo,
        code: codigo
      })
    });
    const dados = await r.json();
    if (!dados.access_token) return voltar({ login_erro: "recusado" }, convite);
    return voltar({ login_token: dados.access_token, login_modo: modo }, convite);
  } catch {
    return voltar({ login_erro: "rede" }, convite);
  }
}
export {
  GET
};
