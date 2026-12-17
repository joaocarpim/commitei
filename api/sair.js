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
async function apagarAutorizacao(c, token) {
  const r = await fetch(`https://api.github.com/applications/${c.id}/grant`, {
    method: "DELETE",
    headers: {
      accept: "application/vnd.github+json",
      authorization: `Basic ${btoa(`${c.id}:${c.segredo}`)}`,
      "content-type": "application/json",
      "user-agent": "commitei"
    },
    body: JSON.stringify({ access_token: token })
  });
  return r.status;
}
async function revogar(token) {
  if (!/^[\w-]{20,255}$/.test(token)) return false;
  const ordem = token.startsWith("gho_") ? ["amplo"] : token.startsWith("ghu_") ? ["app"] : ["app", "amplo"];
  try {
    for (const modo of ordem) {
      const c = credenciais(modo);
      if (!c) continue;
      const status = await apagarAutorizacao(c, token);
      if (status === 204 || status === 404 && ordem.length === 1) return true;
    }
    return false;
  } catch {
    return false;
  }
}
var TRINTA_DIAS = 30 * 24 * 3600;

// servidor/sair.ts
var cors = { "access-control-allow-origin": "*", "cache-control": "no-store" };
async function POST(req) {
  if (!credenciais("app") && !credenciais("amplo")) return new Response("sem-login", { status: 503, headers: cors });
  const ok = await revogar((await req.text()).trim());
  return new Response(ok ? "ok" : "falhou", { status: ok ? 200 : 502, headers: cors });
}
export {
  POST
};
