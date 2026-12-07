// Gerado por servidor/empacotar.mjs. Não edite: altere servidor/ e rode npm run api.

// src/core/stats.ts
var IGNORADAS = new Set("the and for with from into this that merge branch pull request para com uma uns umas nos nas das dos que n\xE3o por mais sem como seu sua ser foi s\xE3o tem mas tamb\xE9m isso esse essa este esta aqui ainda quando onde pra pro num numa ele ela eles elas voc\xEA nosso nossa est\xE1 est\xE3o".split(" "));

// servidor/comum.ts
var SITE = process.env.COMMITEI_SITE_URL || "https://joaocarpim.github.io/commitei/";
var REDIS_URL = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL || "";
var REDIS_TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN || "";
var temRedis = Boolean(REDIS_URL && REDIS_TOKEN);
async function redis(comandos) {
  if (!temRedis) return null;
  try {
    const r = await fetch(`${REDIS_URL}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${REDIS_TOKEN}`, "content-type": "application/json" },
      body: JSON.stringify(comandos.map((c) => c.map(String)))
    });
    if (!r.ok) return null;
    const dados = await r.json();
    return dados.map((d) => d.result);
  } catch {
    return null;
  }
}
var SEIS_HORAS = 6 * 3600 * 1e3;
var CODIGO_CONVITE = /^[a-z0-9]{10}$/;
var TRINTA_DIAS = 30 * 24 * 3600;

// servidor/convite.ts
var cors = { "access-control-allow-origin": "*", "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };
var resposta = (corpo, status = 200) => new Response(JSON.stringify(corpo), { status, headers: cors });
function novoCodigo() {
  const letras = "abcdefghijkmnpqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return [...bytes].map((b) => letras[b % letras.length]).join("");
}
async function POST(req) {
  if (!temRedis) return resposta({ erro: "Convites precisam do Redis ligado no servidor." }, 503);
  const tipo = (await req.text()).trim();
  if (tipo !== "versus" && tipo !== "time") return resposta({ erro: "Tipo inv\xE1lido." }, 400);
  const codigo = novoCodigo();
  const r = await redis([["SET", `convite:${codigo}`, JSON.stringify({ tipo, criado: Date.now() }), "EX", TRINTA_DIAS, "NX"]]);
  if (!r || r[0] !== "OK") return resposta({ erro: "N\xE3o consegui criar o convite. Tente de novo." }, 503);
  return resposta({ codigo, tipo });
}
async function GET(req) {
  if (!temRedis) return resposta({ erro: "Convites precisam do Redis ligado no servidor." }, 503);
  const codigo = new URL(req.url).searchParams.get("c") || "";
  if (!CODIGO_CONVITE.test(codigo)) return resposta({ erro: "Convite inv\xE1lido." }, 400);
  const r = await redis([["GET", `convite:${codigo}`], ["HVALS", `convite:${codigo}:membros`]]);
  if (!r || !r[0]) return resposta({ erro: "Esse convite n\xE3o existe ou j\xE1 expirou." }, 404);
  const { tipo } = JSON.parse(r[0]);
  const membros = (r[1] || []).map((m) => JSON.parse(m));
  return resposta({ codigo, tipo, membros });
}
export {
  GET,
  POST
};
