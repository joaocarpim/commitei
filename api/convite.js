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
async function limitar(req, nome, maximo, janelaSeg) {
  if (!temRedis) return true;
  const ip = (req.headers.get("x-forwarded-for") || "").split(",")[0].trim() || req.headers.get("x-real-ip") || "desconhecido";
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(`commitei:${ip}`));
  const id = [...new Uint8Array(d)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
  const chave = `limite:${nome}:${id}`;
  const r = await redis([["INCR", chave], ["EXPIRE", chave, janelaSeg, "NX"]]);
  return !r || Number(r[0]) <= maximo;
}

// servidor/convite.ts
var cors = { "access-control-allow-origin": "*", "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };
var resposta = (corpo, status = 200) => new Response(JSON.stringify(corpo), { status, headers: cors });
function aleatorio(tamanho) {
  const letras = "abcdefghijkmnpqrstuvwxyz23456789";
  return [...crypto.getRandomValues(new Uint8Array(tamanho))].map((b) => letras[b % letras.length]).join("");
}
async function hash(texto) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
function iguais(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
async function POST(req) {
  if (!temRedis) return resposta({ erro: "Convites precisam do Redis ligado no servidor." }, 503);
  const corpo = (await req.text()).trim();
  if (corpo === "versus" || corpo === "time") {
    if (!await limitar(req, "convite", 10, 3600)) return resposta({ erro: "Voc\xEA criou muitos convites em pouco tempo. Tente de novo daqui a uma hora." }, 429);
    const codigo = aleatorio(10);
    const chave = aleatorio(32);
    const dados = { tipo: corpo, criado: Date.now(), dono: await hash(chave) };
    const r = await redis([["SET", `convite:${codigo}`, JSON.stringify(dados), "EX", TRINTA_DIAS, "NX"]]);
    if (!r || r[0] !== "OK") return resposta({ erro: "N\xE3o consegui criar o convite. Tente de novo." }, 503);
    return resposta({ codigo, tipo: corpo, chave });
  }
  let p;
  try {
    p = JSON.parse(corpo);
  } catch {
    return resposta({ erro: "Pedido inv\xE1lido." }, 400);
  }
  if (!p.c || !CODIGO_CONVITE.test(p.c) || typeof p.chave !== "string") return resposta({ erro: "Pedido inv\xE1lido." }, 400);
  const atual = await redis([["GET", `convite:${p.c}`]]);
  if (!atual || !atual[0]) return resposta({ erro: "Esse convite n\xE3o existe ou j\xE1 expirou." }, 404);
  const { dono } = JSON.parse(atual[0]);
  if (!dono || !iguais(dono, await hash(p.chave))) return resposta({ erro: "S\xF3 quem criou o convite pode fazer isso." }, 403);
  if (p.acao === "fechar") {
    await redis([["DEL", `convite:${p.c}`, `convite:${p.c}:membros`]]);
    return resposta({ ok: true });
  }
  if (p.acao === "remover" && typeof p.usuario === "string" && /^[a-z\d](?:[a-z\d-]{0,38})$/i.test(p.usuario)) {
    await redis([["HDEL", `convite:${p.c}:membros`, p.usuario.toLowerCase(), `local:${p.usuario.toLowerCase()}`]]);
    return resposta({ ok: true });
  }
  return resposta({ erro: "Pedido inv\xE1lido." }, 400);
}
async function GET(req) {
  if (!temRedis) return resposta({ erro: "Convites precisam do Redis ligado no servidor." }, 503);
  const codigo = new URL(req.url).searchParams.get("c") || "";
  if (!CODIGO_CONVITE.test(codigo)) return resposta({ erro: "Convite inv\xE1lido." }, 400);
  const r = await redis([["GET", `convite:${codigo}`], ["HVALS", `convite:${codigo}:membros`]]);
  if (!r || !r[0]) return resposta({ erro: "Esse convite n\xE3o existe ou foi fechado." }, 404);
  const { tipo } = JSON.parse(r[0]);
  const membros = (r[1] || []).map((m) => JSON.parse(m));
  return resposta({ codigo, tipo, membros });
}
export {
  GET,
  POST
};
