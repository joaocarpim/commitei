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

// servidor/publicar.ts
var cors = { "access-control-allow-origin": "*", "cache-control": "no-store", "content-type": "application/json; charset=utf-8" };
var resposta = (corpo, status = 200) => new Response(JSON.stringify(corpo), { status, headers: cors });
var LIMITE = { versus: 2, time: 5 };
async function POST(req) {
  const bruto = await req.text();
  let p;
  try {
    p = JSON.parse(bruto);
  } catch {
    return resposta({ erro: "Pedido inv\xE1lido." }, 400);
  }
  const token = typeof p.token === "string" ? p.token : "";
  const terminar = async (corpo, status = 200) => resposta({ ...corpo, revogado: await revogar(token) }, status);
  if (bruto.length > 3e6) return terminar({ erro: "Dados grandes demais." }, 413);
  if (!temRedis) return terminar({ erro: "Convites precisam do Redis ligado no servidor." }, 503);
  if (!await limitar(req, "publicar", 30, 3600)) return terminar({ erro: "Muitas tentativas em pouco tempo. Tente de novo daqui a uma hora." }, 429);
  if (!p.c || !CODIGO_CONVITE.test(p.c) || !p.stats || !p.perfil?.usuario) return terminar({ erro: "Pedido inv\xE1lido." }, 400);
  if (p.local === true) {
    const apelido = String(p.apelido || "").trim();
    if (!/^[a-z\d](?:[a-z\d-]{0,38})$/i.test(apelido)) return terminar({ erro: "Escolha um nome com letras, n\xFAmeros ou h\xEDfen." }, 400);
    p.perfil = { ...p.perfil, usuario: apelido, nome: apelido };
    p.stats = { ...p.stats, usuario: apelido };
  }
  let login = "";
  if (p.local === true) login = String(p.apelido).trim();
  else try {
    const r = await fetch("https://api.github.com/user", { headers: { accept: "application/vnd.github+json", authorization: `Bearer ${token}`, "user-agent": "commitei" } });
    if (r.ok) login = (await r.json()).login || "";
  } catch {
  }
  const dono = login.toLowerCase();
  if (!p.local && (!dono || dono !== String(p.stats.usuario).toLowerCase() || dono !== String(p.perfil?.usuario).toLowerCase())) {
    return terminar({ erro: "N\xE3o consegui confirmar que esses n\xFAmeros s\xE3o seus." }, 403);
  }
  const chave = `convite:${p.c}`;
  const campo = p.local ? `local:${dono}` : dono;
  const atual = await redis([["GET", chave], ["HEXISTS", `${chave}:membros`, campo], ["HLEN", `${chave}:membros`], ["HEXISTS", `${chave}:membros`, dono]]);
  if (!atual || !atual[0]) return terminar({ erro: "Esse convite n\xE3o existe ou j\xE1 expirou." }, 404);
  const { tipo } = JSON.parse(String(atual[0]));
  if (p.local && Number(atual[3])) return terminar({ erro: `@${login} j\xE1 est\xE1 no convite com login. Use outro nome.` }, 409);
  if (!Number(atual[1]) && Number(atual[2]) >= LIMITE[tipo]) return terminar({ erro: tipo === "versus" ? "Esse duelo j\xE1 tem duas pessoas." : "Esse squad j\xE1 est\xE1 cheio." }, 409);
  const stats = { ...p.stats, desesperadas: [], palavras: [], usuario: login };
  const perfil = { usuario: login, nome: String(p.perfil.nome || login).slice(0, 80), avatar: `https://avatars.githubusercontent.com/${login}`, estrelas: p.local ? null : typeof p.perfil.estrelas === "number" ? p.perfil.estrelas : null };
  const RELOGIO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/;
  const commits = (Array.isArray(p.commits) ? p.commits : []).slice(0, 2e4).flatMap((c, i) => {
    if (typeof c?.relogio !== "string" || !RELOGIO.test(c.relogio)) return [];
    const idiomas = {};
    for (const [k, v] of Object.entries(c.idiomas || {}).slice(0, 12)) if (typeof v === "number" && k.length <= 40) idiomas[k] = v;
    const repo = typeof c.repo === "string" && c.repo.length <= 140 ? c.repo : "repo";
    return [{ hash: `p${i}`, relogio: c.relogio, data: c.relogio.slice(0, 10), hora: Number(c.relogio.slice(11, 13)), minuto: Number(c.relogio.slice(14, 16)), msg: "", add: Number(c.add) || 0, del: Number(c.del) || 0, idiomas, repo }];
  });
  const ate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit" }).format(/* @__PURE__ */ new Date());
  const ttl = await redis([["TTL", chave]]);
  const resto = Math.max(60, Number(ttl?.[0]) || TRINTA_DIAS);
  await redis([["HSET", `${chave}:membros`, campo, JSON.stringify({ stats, perfil, commits, ate, quando: Date.now(), verificado: !p.local })], ["EXPIRE", `${chave}:membros`, resto], ...p.local ? [] : [["HDEL", `${chave}:membros`, `local:${dono}`]]]);
  return terminar({ ok: true, tipo });
}
export {
  POST
};
