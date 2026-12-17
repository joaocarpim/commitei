// Gerado por servidor/empacotar.mjs. Não edite: altere servidor/ e rode npm run api.

// src/core/datas.ts
function numeroDoDia(data) {
  const [a, m, d] = data.split("-").map(Number);
  return Math.round(Date.UTC(a, m - 1, d) / 864e5);
}
function dataDoNumero(n) {
  return new Date(n * 864e5).toISOString().slice(0, 10);
}
function diaDaSemana(data) {
  const [a, m, d] = data.split("-").map(Number);
  return new Date(Date.UTC(a, m - 1, d)).getUTCDay();
}
function diasNoAno(ano) {
  return ano % 4 === 0 && ano % 100 !== 0 || ano % 400 === 0 ? 366 : 365;
}

// src/core/render.ts
var L = 1080;
var M = 84;
var LARG = L - M * 2;
var COR = {
  cobalto: "#2336F0",
  ouro: "#FFC529",
  pinho: "#0F5B46",
  gelo: "#EEF1F6",
  rosa: "#FF3E8E",
  verdeClaro: "#7EF0B4",
  violeta: "#6D3BF2",
  tangerina: "#FF6A2B",
  tinta: "#15152B",
  branco: "#FFFFFF"
};
function esc(s) {
  return String(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u2028\u2029]/g, "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}
function fmt(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
function t(x, y, s, { size = 48, peso = 500, cor = COR.branco, anc = "start", ls = 0, op = 1 } = {}) {
  return `<text x="${x}" y="${y}" font-size="${size}" font-weight="${peso}" fill="${cor}" text-anchor="${anc}" letter-spacing="${ls}"${op < 1 ? ` opacity="${op}"` : ""}>${esc(s)}</text>`;
}
function ajustar(texto, largura, maximo, fator = 0.58) {
  return Math.min(maximo, largura / (Math.max(1, String(texto).length) * fator));
}

// src/core/versus.ts
function placar(a, b) {
  const categorias = [
    { rotulo: "Commits", a: a.total, b: b.total, texto: fmt },
    { rotulo: "Dias ativos", a: a.dias, b: b.dias, texto: fmt },
    { rotulo: "Maior sequ\xEAncia", a: a.sequencia.dias, b: b.sequencia.dias, texto: (v) => `${v} d` },
    { rotulo: "Madrugada", a: a.madrugadaPct, b: b.madrugadaPct, texto: (v) => `${Math.round(v * 100)}%` },
    { rotulo: "Deploy na sexta", a: a.sextou, b: b.sextou, texto: fmt }
  ];
  if (a.estrelas !== null && b.estrelas !== null) categorias.push({ rotulo: "Estrelas", a: a.estrelas, b: b.estrelas, texto: fmt });
  let pontosA = 0;
  let pontosB = 0;
  for (const c of categorias) {
    if (c.a > c.b) pontosA++;
    else if (c.b > c.a) pontosB++;
  }
  return { categorias, pontosA, pontosB, vencedor: pontosA > pontosB ? "a" : pontosB > pontosA ? "b" : null };
}
function iniciais(s) {
  return (s.usuario || s.nome || "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase() || "?";
}
function avatarSvg(lado, cx, cy, r, id, anel) {
  const seguro = lado.avatar && /^data:image\/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(lado.avatar) ? lado.avatar : null;
  const miolo = seguro ? `<clipPath id="${id}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath><image href="${seguro}" x="${cx - r}" y="${cy - r}" width="${r * 2}" height="${r * 2}" clip-path="url(#${id})" preserveAspectRatio="xMidYMid slice"/>` : `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${COR.tinta}"/>` + t(cx, cy + r * 0.32, iniciais(lado.stats), { size: r * 0.9, peso: 800, anc: "middle" });
  return miolo + `<circle cx="${cx}" cy="${cy}" r="${r + 6}" fill="none" stroke="${anel}" stroke-width="12"/>`;
}
function coroa(cx, y, larg, cor = COR.ouro) {
  const h = larg * 0.62;
  const x = cx - larg / 2;
  return `<path d="M${x} ${y + h} L${x} ${y + h * 0.25} L${x + larg * 0.27} ${y + h * 0.58} L${cx} ${y} L${x + larg * 0.73} ${y + h * 0.58} L${x + larg} ${y + h * 0.25} L${x + larg} ${y + h} Z" fill="${cor}" stroke="${COR.tinta}" stroke-width="5" stroke-linejoin="round"/>`;
}
var METADE = LARG / 2 - 36;

// src/core/conquistas.ts
var dia = (s, mmdd) => s.porDia[`${s.ano}-${mmdd}`] || 0;
var REGRAS = [
  { id: "centena", nome: "Centen\xE1rio", descricao: "100 commits no ano", dica: "Chegue a 100 commits no ano", cor: "#4F61F6", teste: (s) => s.total >= 100 },
  { id: "milhar", nome: "Mil e uma noites", descricao: "1.000 commits no ano", dica: "Chegue a 1.000 commits no ano", cor: "#6D3BF2", teste: (s) => s.total >= 1e3 },
  { id: "semana", nome: "Semana cheia", descricao: "7 dias seguidos com commit", dica: "Commite 7 dias seguidos", cor: "#5BE49B", teste: (s) => s.sequencia.dias >= 7 },
  { id: "mes", nome: "M\xEAs de ferro", descricao: "30 dias seguidos com commit", dica: "Commite 30 dias seguidos", cor: "#0F5B46", teste: (s) => s.sequencia.dias >= 30 },
  { id: "coruja", nome: "Turno da noite", descricao: "50 commits depois da meia-noite", dica: "Fa\xE7a 50 commits entre 0h e 6h", cor: "#15152B", teste: (s) => s.madrugada >= 50 },
  { id: "galo", nome: "Primeiro a chegar", descricao: "20% dos commits antes das 8h", dica: "Fa\xE7a 20% dos commits antes das 8h", cor: "#FF6A2B", teste: (s) => s.manhaCedoPct >= 0.2 },
  { id: "sextou", nome: "Sem medo da sexta", descricao: "10 commits na sexta depois das 16h", dica: "Commite 10 vezes numa sexta depois das 16h", cor: "#FFC529", teste: (s) => s.sextou >= 10 },
  { id: "feriado", nome: "Feriado? Que feriado?", descricao: "Commitou em feriado nacional", dica: "Commite num feriado nacional", cor: "#FF3E8E", teste: (s) => s.feriadoTotal > 0 },
  { id: "natal", nome: "Papai Noel do c\xF3digo", descricao: "Commitou no Natal", dica: "Commite no dia 25 de dezembro", cor: "#E02424", teste: (s) => dia(s, "12-25") > 0 },
  { id: "reveillon", nome: "Virada no terminal", descricao: "Commitou no \xFAltimo dia do ano", dica: "Commite no dia 31 de dezembro", cor: "#FFC529", teste: (s) => dia(s, "12-31") > 0 },
  { id: "maratona", nome: "Maratona", descricao: "10 commits ou mais num dia s\xF3", dica: "Fa\xE7a 10 commits num dia s\xF3", cor: "#6D3BF2", teste: (s) => (s.diaInsano?.commits ?? 0) >= 10 },
  { id: "fimdesemana", nome: "Plant\xE3o", descricao: "25% dos commits no fim de semana", dica: "Fa\xE7a 25% dos commits no s\xE1bado e no domingo", cor: "#0F5B46", teste: (s) => s.fimDeSemanaPct >= 0.25 },
  { id: "segunda", nome: "Segunda? N\xE3o conhe\xE7o", descricao: "Nenhum commit numa segunda-feira", dica: "Passe o ano sem commitar numa segunda (com 50+ commits)", cor: "#4F61F6", teste: (s) => s.total >= 50 && s.semana[1] === 0 },
  { id: "fix", nome: "Bombeiro", descricao: '30% dos commits com "fix"', dica: 'Use "fix" em 30% das mensagens', cor: "#FF6A2B", teste: (s) => s.total >= 20 && s.contagens.fix / s.total >= 0.3 },
  { id: "poliglota", nome: "Poliglota", descricao: "4 linguagens ou mais", dica: "Mexa em 4 linguagens diferentes", cor: "#5BE49B", teste: (s) => s.idiomas.length >= 4 },
  { id: "almoco", nome: "Marmita e merge", descricao: "15 commits na hora do almo\xE7o", dica: "Fa\xE7a 15 commits entre 12h e 13h", cor: "#FF3E8E", teste: (s) => s.almoco >= 15 }
];
function conquistas(s) {
  return REGRAS.map((r) => ({ id: r.id, nome: r.nome, descricao: r.descricao, dica: r.dica, cor: r.cor, ganhou: s.total > 0 && r.teste(s) }));
}
var TOTAL_CONQUISTAS = REGRAS.length;

// src/core/nivel.ts
var NIVEIS = [
  [0, "Estagi\xE1rio do Commit", "Todo s\xEAnior j\xE1 foi estagi\xE1rio. O primeiro push \xE9 o mais dif\xEDcil."],
  [400, "J\xFAnior Destemido", "J\xE1 quebrou a produ\xE7\xE3o uma vez e aprendeu. Isso \xE9 crescer."],
  [1200, "Pleno Confiante", "Entrega com const\xE2ncia. O time j\xE1 confia no seu merge."],
  [2800, "S\xEAnior S\xE1bio", "Resolve antes de algu\xE9m perceber que estava quebrado."],
  [5500, "Tech Lead Lend\xE1rio", "Os commits contam a hist\xF3ria do projeto, e muitos s\xE3o seus."],
  [9e3, "Lenda do Git", "Quando voc\xEA commita, o GitHub sente."],
  [15e3, "Mito do Merge", "Existe uma pasta s\xF3 com as suas hist\xF3rias de guerra."]
];
function xpDe(s) {
  const selos = conquistas(s).filter((c) => c.ganhou).length;
  return Math.round(s.total * 2 + s.dias * 8 + s.sequencia.dias * 15 + selos * 60 + Math.min(s.nRepos, 30) * 10);
}
function nivel(s) {
  const xp = xpDe(s);
  let i = 0;
  while (i + 1 < NIVEIS.length && xp >= NIVEIS[i + 1][0]) i++;
  const [piso, titulo, frase] = NIVEIS[i];
  const prox = NIVEIS[i + 1] ?? null;
  const teto = prox ? prox[0] : null;
  const falta = teto ? teto - xp : 0;
  const missoes = [];
  if (teto) {
    const diasFaltando = Math.ceil(falta / 8 / 2);
    missoes.push({ id: "dias", texto: `Commitar em mais ${diasFaltando} dias diferentes`, xp: diasFaltando * 8 });
    if (s.sequencia.dias < 30) {
      const meta = s.sequencia.dias < 7 ? 7 : 30;
      missoes.push({ id: "sequencia", texto: `Fazer uma sequ\xEAncia de ${meta} dias seguidos`, xp: (meta - s.sequencia.dias) * 15 });
    }
    const bloqueada = conquistas(s).find((c) => !c.ganhou);
    if (bloqueada) missoes.push({ id: `selo-${bloqueada.id}`, texto: `Destravar "${bloqueada.nome}": ${bloqueada.dica.toLowerCase()}`, xp: 60 });
    missoes.push({ id: "commits", texto: `Fazer mais ${Math.ceil(falta / 2 / 2)} commits`, xp: Math.ceil(falta / 2 / 2) * 2 });
  }
  return {
    xp,
    nivel: i + 1,
    titulo,
    frase,
    piso,
    teto,
    proximo: prox ? prox[1] : null,
    progresso: teto ? Math.min(1, (xp - piso) / (teto - piso)) : 1,
    missoes
  };
}
var TOTAL_NIVEIS = NIVEIS.length;

// src/core/og.ts
var W = 1200;
var H = 630;
var FONTE = "'Bricolage Grotesque','Segoe UI','Helvetica Neue',Arial,sans-serif";
var nomeDe = (s) => s.usuario ? `@${s.usuario}` : s.nome || "Voc\xEA";
function base(fundo, corpo) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" font-family="${FONTE}"><rect width="${W}" height="${H}" fill="${fundo}"/>${corpo}` + t(60, 590, "commitei", { size: 34, peso: 800 }) + t(W - 60, 590, "o Wrapped do seu ano de c\xF3digo", { size: 26, anc: "end", op: 0.75 }) + "</svg>";
}
function ogPerfil(p) {
  const s = p.stats;
  const n = nivel(s);
  const numeros = [[fmt(s.total), "commits"], [fmt(s.dias), "dias ativos"], [`${s.sequencia.dias}`, "dias seguidos"], [`${String(s.horaCampea).padStart(2, "0")}h`, "hora favorita"]];
  let blocos = "";
  numeros.forEach(([v, r], i) => {
    const x = 420 + i % 2 * 360;
    const y = 300 + Math.floor(i / 2) * 120;
    blocos += t(x, y, v, { size: 72, peso: 800, cor: i === 0 ? COR.ouro : COR.branco }) + t(x, y + 36, r, { size: 26, op: 0.8 });
  });
  const titulo = `${nomeDe(s)} em ${s.ano}`;
  const corpo = avatarSvg(p, 200, 280, 140, "og-a", COR.ouro) + t(420, 130, titulo, { size: ajustar(titulo, 720, 64, 0.56), peso: 800 }) + t(420, 190, `${s.persona.titulo}, ${n.titulo}`, { size: ajustar(`${s.persona.titulo}, ${n.titulo}`, 720, 36, 0.56), cor: COR.ouro, peso: 800 }) + blocos + t(200, 480, `${fmt(n.xp)} XP`, { size: 34, peso: 800, anc: "middle" });
  return base(COR.cobalto, corpo);
}
function ogVersus(a, b) {
  const p = placar(a.stats, b.stats);
  const vencedor = p.vencedor === "a" ? a : p.vencedor === "b" ? b : null;
  const corpo = `<path d="M0 0 L${W * 0.58} 0 L${W * 0.42} ${H} L0 ${H} Z" fill="${COR.cobalto}"/><path d="M${W * 0.58} 0 L${W} 0 L${W} ${H} L${W * 0.42} ${H} Z" fill="${COR.rosa}"/>` + avatarSvg(a, 230, 270, 130, "og-va", p.vencedor === "a" ? COR.ouro : COR.branco) + avatarSvg(b, W - 230, 270, 130, "og-vb", p.vencedor === "b" ? COR.ouro : COR.branco) + (p.vencedor === "a" ? coroa(230, 60, 110) : "") + (p.vencedor === "b" ? coroa(W - 230, 60, 110) : "") + t(230, 460, nomeDe(a.stats), { size: ajustar(nomeDe(a.stats), 380, 40, 0.56), peso: 800, anc: "middle" }) + t(W - 230, 460, nomeDe(b.stats), { size: ajustar(nomeDe(b.stats), 380, 40, 0.56), peso: 800, anc: "middle" }) + t(W / 2, 250, "VS", { size: 120, peso: 800, cor: COR.ouro, anc: "middle" }) + t(W / 2, 350, `${p.pontosA} \xD7 ${p.pontosB}`, { size: 64, peso: 800, anc: "middle" }) + t(W / 2, 520, vencedor ? `${nomeDe(vencedor.stats)} levou ${a.stats.ano}` : "Empate t\xE9cnico", { size: 40, peso: 800, anc: "middle" });
  return base(COR.violeta, corpo);
}
function ogTime(membros) {
  const ordem = [...membros].sort((x, y) => xpDe(y.stats) - xpDe(x.stats));
  const passo = 1080 / ordem.length;
  let fotos = "";
  ordem.forEach((m, i) => {
    const cx = 60 + passo * i + passo / 2;
    const r = i === 0 ? 100 : 72;
    fotos += avatarSvg(m, cx, 300, r, `og-t${i}`, i === 0 ? COR.ouro : COR.branco);
    if (i === 0) fotos += coroa(cx, 300 - r - 90, 100);
    fotos += t(cx, 300 + r + 50, `${i + 1}\xBA ${nomeDe(m.stats)}`, { size: ajustar(`${i + 1}\xBA ${nomeDe(m.stats)}`, passo - 10, 30, 0.56), peso: 800, anc: "middle" });
  });
  const corpo = t(60, 100, `O ranking do time em ${ordem[0]?.stats.ano ?? ""}`, { size: 56, peso: 800 }) + fotos;
  return base(COR.violeta, corpo);
}

// src/dados/github.ts
var API = "https://api.github.com";
var ErroGithub = class extends Error {
  constructor(message, tipo) {
    super(message);
    this.tipo = tipo;
  }
  tipo;
};
var esperar = (ms, sinal) => new Promise((ok, falha) => {
  const t2 = setTimeout(ok, ms);
  sinal?.addEventListener("abort", () => {
    clearTimeout(t2);
    falha(new DOMException("Cancelado", "AbortError"));
  }, { once: true });
});
function usuarioValido(texto) {
  const u = texto.trim().replace(/^@/, "").replace(/^https?:\/\/(www\.)?github\.com\//i, "").replace(/\/.*$/, "");
  return /^[a-z\d](?:[a-z\d]|-(?=[a-z\d])){0,38}$/i.test(u) ? u : null;
}
function itemParaCommit(item) {
  if (item.parents.length > 1) return null;
  const iso = item.commit.author.date;
  const relogio = iso.slice(0, 19);
  return {
    hash: item.sha,
    relogio,
    data: relogio.slice(0, 10),
    hora: Number(relogio.slice(11, 13)),
    minuto: Number(relogio.slice(14, 16)),
    msg: item.commit.message.split("\n")[0].trim(),
    add: 0,
    del: 0,
    idiomas: {},
    repo: item.repository.full_name
  };
}
var ClienteGithub = class {
  constructor(buscar = (...a) => fetch(...a), aoEsperar = () => {
  }, dormir = esperar) {
    this.buscar = buscar;
    this.aoEsperar = aoEsperar;
    this.dormir = dormir;
  }
  buscar;
  aoEsperar;
  dormir;
  ultimaBusca = 0;
  async pedir(caminho, sinal) {
    for (let tentativa = 0; tentativa < 5; tentativa++) {
      if (caminho.startsWith("/search/")) {
        const espera = this.ultimaBusca + 1500 - Date.now();
        if (espera > 0) await this.dormir(espera, sinal);
        this.ultimaBusca = Date.now();
      }
      let r;
      try {
        r = await this.buscar(API + caminho, { headers: { Accept: "application/vnd.github+json" }, signal: sinal });
      } catch (e) {
        if (e.name === "AbortError") throw e;
        throw new ErroGithub("N\xE3o consegui falar com o GitHub. Confira a sua conex\xE3o.", "rede");
      }
      if (r.ok) return await r.json();
      if (r.status === 404 || r.status === 422) throw new ErroGithub("nao-encontrado", "nao-encontrado");
      const restante = r.headers.get("x-ratelimit-remaining");
      const reset = Number(r.headers.get("x-ratelimit-reset"));
      const corpo = r.status === 403 || r.status === 429 ? await r.text().catch(() => "") : "";
      const secundario = /secondary rate limit/i.test(corpo);
      if ((r.status === 403 || r.status === 429) && (restante === "0" || r.headers.get("retry-after") || secundario)) {
        const retry = Number(r.headers.get("retry-after"));
        const ate = retry ? Date.now() + retry * 1e3 : secundario ? Date.now() + 3e4 * (tentativa + 1) : reset * 1e3 + 1e3;
        const ms = ate - Date.now();
        if (ms > 5 * 60 * 1e3) {
          throw new ErroGithub("O GitHub limitou as consultas da sua rede por um tempo. Tente de novo mais tarde ou use a importa\xE7\xE3o do log.", "limite");
        }
        this.aoEsperar(ate);
        await this.dormir(Math.max(0, ms), sinal);
        continue;
      }
      throw new ErroGithub(`O GitHub respondeu com erro ${r.status}.`, "outro");
    }
    throw new ErroGithub("O GitHub continuou recusando as consultas. Tente de novo em alguns minutos.", "limite");
  }
  async perfil(usuario, sinal) {
    let u;
    try {
      u = await this.pedir(`/users/${encodeURIComponent(usuario)}`, sinal);
    } catch (e) {
      if (e instanceof ErroGithub && e.tipo === "nao-encontrado") throw new ErroGithub(`N\xE3o achei o perfil @${usuario} no GitHub.`, "nao-encontrado");
      throw e;
    }
    let repos = [];
    try {
      repos = await this.pedir(`/users/${encodeURIComponent(u.login)}/repos?per_page=100&sort=pushed&type=owner`, sinal);
    } catch (e) {
      if (e.name === "AbortError") throw e;
    }
    const estrelas = repos.length ? repos.filter((r) => !r.fork).reduce((a, r) => a + r.stargazers_count, 0) : null;
    return { perfil: { usuario: u.login, nome: u.name || u.login, avatar: u.avatar_url, estrelas }, repos };
  }
  async commits(usuario, ano, aoProgresso = () => {
  }, sinal) {
    const porHash = /* @__PURE__ */ new Map();
    let fim = `${ano}-12-31`;
    let total = 0;
    for (let rodada = 0; rodada < 30; rodada++) {
      let maisAntiga = "";
      let pagina = 1;
      let cheia = false;
      for (; pagina <= 10; pagina++) {
        const q = encodeURIComponent(`author:${usuario} author-date:${ano}-01-01..${fim}`);
        let r;
        try {
          r = await this.pedir(`/search/commits?q=${q}&sort=author-date&order=desc&per_page=100&page=${pagina}`, sinal);
        } catch (e) {
          if (e instanceof ErroGithub && e.tipo === "nao-encontrado") throw new ErroGithub(`N\xE3o achei o perfil @${usuario} no GitHub.`, "nao-encontrado");
          throw e;
        }
        if (rodada === 0 && pagina === 1) total = r.total_count;
        for (const item of r.items) {
          const c = itemParaCommit(item);
          if (c && c.data.startsWith(`${ano}-`)) porHash.set(c.hash, c);
          const d = item.commit.author.date.slice(0, 10);
          if (!maisAntiga || d < maisAntiga) maisAntiga = d;
        }
        aoProgresso({ etapa: "Lendo os commits", recebidos: porHash.size, total: Math.max(total, porHash.size) });
        if (r.items.length < 100) break;
        if (pagina === 10) cheia = true;
      }
      if (!cheia || !maisAntiga || maisAntiga === fim || maisAntiga < `${ano}-01-01`) break;
      fim = maisAntiga;
    }
    return [...porHash.values()].sort((a, b) => a.relogio < b.relogio ? -1 : a.relogio > b.relogio ? 1 : 0);
  }
  // Linguagem de cada commit pela linguagem principal do repositório.
  async linguagens(commits, repos, sinal) {
    const conhecidas = new Map(repos.map((r) => [r.full_name.toLowerCase(), r.language]));
    const contagem = /* @__PURE__ */ new Map();
    for (const c of commits) contagem.set(c.repo, (contagem.get(c.repo) || 0) + 1);
    const faltam = [...contagem.entries()].filter(([nome]) => !conhecidas.has(nome.toLowerCase())).sort((a, b) => b[1] - a[1]).slice(0, 6);
    for (const [nome] of faltam) {
      try {
        const r = await this.pedir(`/repos/${nome}`, sinal);
        conhecidas.set(nome.toLowerCase(), r.language);
      } catch (e) {
        if (e.name === "AbortError") throw e;
        conhecidas.set(nome.toLowerCase(), null);
      }
    }
    for (const c of commits) {
      const lang = conhecidas.get(c.repo.toLowerCase());
      if (lang) c.idiomas = { [lang]: 1 };
    }
  }
};

// src/core/feriados.ts
function pascoa(ano) {
  const a = ano % 19;
  const b = Math.floor(ano / 100);
  const c = ano % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia3 = (h + l - 7 * m + 114) % 31 + 1;
  return Date.UTC(ano, mes - 1, dia3);
}
function feriados(ano) {
  const p = pascoa(ano);
  const DIA = 864e5;
  const iso = (ms) => new Date(ms).toISOString().slice(0, 10);
  const lista = [
    [`${ano}-01-01`, "Ano-Novo"],
    [iso(p - 48 * DIA), "Carnaval"],
    [iso(p - 47 * DIA), "Carnaval"],
    [iso(p - 2 * DIA), "Sexta-feira Santa"],
    [`${ano}-04-21`, "Tiradentes"],
    [`${ano}-05-01`, "Dia do Trabalho"],
    [iso(p + 60 * DIA), "Corpus Christi"],
    [`${ano}-09-07`, "Independ\xEAncia"],
    [`${ano}-10-12`, "Nossa Senhora Aparecida"],
    [`${ano}-11-02`, "Finados"],
    [`${ano}-11-15`, "Proclama\xE7\xE3o da Rep\xFAblica"],
    [`${ano}-12-25`, "Natal"]
  ];
  if (ano >= 2024) lista.push([`${ano}-11-20`, "Consci\xEAncia Negra"]);
  return new Map(lista);
}

// src/core/stats.ts
var NAO_E_LINGUAGEM = /* @__PURE__ */ new Set(["Markdown", "JSON", "YAML", "XML"]);
var PREFIXO_CONVENCIONAL = /^\s*(feat|fix|chore|docs|refactor|test|tests|style|perf|build|ci|revert|hotfix)(\([^)]*\))?!?:\s*/i;
var IGNORADAS = new Set("the and for with from into this that merge branch pull request para com uma uns umas nos nas das dos que n\xE3o por mais sem como seu sua ser foi s\xE3o tem mas tamb\xE9m isso esse essa este esta aqui ainda quando onde pra pro num numa ele ela eles elas voc\xEA nosso nossa est\xE1 est\xE3o".split(" "));
var FRASES_DE_DESESPERO = [
  /agora vai/i,
  /de novo/i,
  /pelo amor/i,
  /socorro/i,
  /por favor/i,
  /\bpls\b|\bplease\b/i,
  /[uú]ltima vez/i,
  /finalmente/i,
  /\bwtf\b|\baff+\b/i,
  /desisto/i,
  /n[aã]o funciona/i,
  /quebrou|quebrei/i,
  /tentando|trying/i,
  /mais uma/i,
  /misericórdia|misericordia/i,
  /meu deus|ai meu/i,
  /try again|one more|once more/i,
  /deveria funcionar|should work/i
];
function tipoDoCommit(msg) {
  const m = msg.toLowerCase();
  if (/^\s*(fix|hotfix|revert)\b|\b(fix|fixes|fixed|bug|bugfix|corrig\w*|corre[cç][aã]o|conserta\w*|erro)\b/.test(m)) return "corrigiu";
  if (/^\s*feat\b|\b(add|adiciona\w*|cria\w*|nov[oa]s?|implementa\w*|feature|inicial|initial)\b/.test(m)) return "criou";
  if (/^\s*(refactor|style|perf|chore)\b|\b(ajust\w*|refator\w*|melhor\w*|limp\w*|remove\w*|atualiza\w*|update\w*|renome\w*|organiza\w*)\b/.test(m)) return "ajustou";
  return "outros";
}
function normalizarMensagem(msg) {
  return msg.toLowerCase().replace(/\d+/g, "#").replace(/\s+/g, " ").trim();
}
function pontuarDesespero(msg, hora, repeticoes) {
  let pontos = 0;
  for (const re of FRASES_DE_DESESPERO) if (re.test(msg)) pontos += 4;
  if (/!{2,}/.test(msg)) pontos += 3;
  if (/\?{2,}/.test(msg)) pontos += 2;
  const letras = msg.replace(/[^A-Za-zÀ-ÿ]/g, "");
  if (letras.length >= 6 && letras.replace(/[^A-ZÀ-Ý]/g, "").length / letras.length > 0.7) pontos += 3;
  if (/(\b[\wÀ-ÿ]+\b)(\s+\1\b)+/i.test(msg)) pontos += 3;
  if (msg.trim().length <= 2) pontos += 2;
  pontos += Math.min(repeticoes, 3) * 2;
  if (hora < 5) pontos += 1;
  return pontos;
}
function topN(mapa, n) {
  return [...mapa.entries()].sort((a, b) => b[1] - a[1] || String(a[0]).localeCompare(String(b[0]))).slice(0, n);
}
function maiorIndice(lista) {
  let melhor = 0;
  lista.forEach((v, i) => {
    if (v > lista[melhor]) melhor = i;
  });
  return melhor;
}
function arquetipo(s) {
  const candidatos = [
    {
      id: "coruja",
      ok: s.madrugadaPct >= 0.18,
      peso: s.madrugadaPct,
      titulo: "A Coruja",
      texto: `${Math.round(s.madrugadaPct * 100)}% dos seus commits sa\xEDram depois da meia-noite. O bug sabe, o travesseiro tamb\xE9m.`
    },
    {
      id: "madrugador",
      ok: s.manhaCedoPct >= 0.2,
      peso: s.manhaCedoPct,
      titulo: "O Madrugador",
      texto: `${Math.round(s.manhaCedoPct * 100)}% dos commits antes das 8h. O caf\xE9 ainda estava quente.`
    },
    {
      id: "plantonista",
      ok: s.fimDeSemanaPct >= 0.22,
      peso: s.fimDeSemanaPct,
      titulo: "O Plantonista",
      texto: `${Math.round(s.fimDeSemanaPct * 100)}% dos commits no fim de semana. A produ\xE7\xE3o agradece, o descanso nem tanto.`
    },
    {
      id: "maratonista",
      ok: s.sequencia.dias >= 30,
      peso: s.sequencia.dias / 60,
      titulo: "O Maratonista",
      texto: `${s.sequencia.dias} dias seguidos com commit. A const\xE2ncia \xE9 o seu superpoder.`
    },
    {
      id: "faxineiro",
      ok: s.linhasDel > s.linhasAdd * 1.1 && s.linhasDel > 500,
      peso: 0.5,
      titulo: "O Faxineiro",
      texto: "Voc\xEA apagou mais linhas do que escreveu. C\xF3digo bom \xE9 c\xF3digo que deixa de existir."
    },
    {
      id: "rajada",
      ok: s.dias >= 30 && s.top10Pct >= 0.4,
      peso: s.top10Pct,
      titulo: "O Rajada",
      texto: `Dez dias concentram ${Math.round(s.top10Pct * 100)}% do seu ano. Quando voc\xEA come\xE7a, n\xE3o para.`
    },
    {
      id: "expediente",
      ok: s.expedientePct >= 0.6,
      peso: s.expedientePct,
      titulo: "O Expediente",
      texto: `${Math.round(s.expedientePct * 100)}% dos commits em hor\xE1rio comercial. Raro, saud\xE1vel e organizado.`
    }
  ].filter((c) => c.ok);
  candidatos.sort((a, b) => b.peso - a.peso);
  if (candidatos[0]) return { id: candidatos[0].id, titulo: candidatos[0].titulo, texto: candidatos[0].texto };
  return { id: "constante", titulo: "O Constante", texto: `Ritmo est\xE1vel, ${s.mediaPorDiaAtivo.toFixed(1).replace(".", ",")} commits por dia ativo. Sem drama.` };
}
function calcular(commits, { ano, nome = "", usuario = "", fonte = "log", estrelas = null }) {
  const horas = Array(24).fill(0);
  const semana = Array(7).fill(0);
  const meses = Array(12).fill(0);
  const porDia = {};
  const linhasPorDia = {};
  const horariosPorDia = {};
  const porRepo = /* @__PURE__ */ new Map();
  const idiomas = /* @__PURE__ */ new Map();
  const palavras = /* @__PURE__ */ new Map();
  const contagens = { fix: 0, ajuste: 0, corrige: 0, wip: 0, teste: 0 };
  let linhasAdd = 0;
  let linhasDel = 0;
  let semMensagemReal = 0;
  const repeticoesNoDia = /* @__PURE__ */ new Map();
  const candidatas = [];
  const listaFeriados = feriados(ano);
  const noFeriado = /* @__PURE__ */ new Map();
  let sextou = 0;
  let sextaMaisTarde = null;
  let almoco = 0;
  const tipos = { criou: 0, corrigiu: 0, ajustou: 0, outros: 0 };
  let maiorCommit = null;
  for (const c of commits) {
    horas[c.hora]++;
    const dow = diaDaSemana(c.data);
    semana[dow]++;
    meses[Number(c.data.slice(5, 7)) - 1]++;
    porDia[c.data] = (porDia[c.data] || 0) + 1;
    linhasPorDia[c.data] = (linhasPorDia[c.data] || 0) + c.add + c.del;
    (horariosPorDia[c.data] ||= []).push(c.relogio.slice(11, 16));
    porRepo.set(c.repo, (porRepo.get(c.repo) || 0) + 1);
    linhasAdd += c.add;
    linhasDel += c.del;
    for (const [lang, n] of Object.entries(c.idiomas)) {
      if (!NAO_E_LINGUAGEM.has(lang)) idiomas.set(lang, (idiomas.get(lang) || 0) + n);
    }
    const msg = c.msg || "";
    if (dow === 5 && c.hora >= 16) {
      sextou++;
      if (!sextaMaisTarde || c.relogio.slice(11) > sextaMaisTarde.relogio.slice(11)) sextaMaisTarde = { data: c.data, hora: c.relogio.slice(11, 16), relogio: c.relogio };
    }
    if (c.hora === 12) almoco++;
    const feriado = listaFeriados.get(c.data);
    if (feriado) noFeriado.set(feriado, (noFeriado.get(feriado) || 0) + 1);
    tipos[tipoDoCommit(msg)]++;
    if (!maiorCommit || c.add + c.del > maiorCommit.linhas) maiorCommit = { linhas: c.add + c.del, data: c.data };
    if (/\b(fix|fixes|fixed|hotfix|bugfix)\b/i.test(msg)) contagens.fix++;
    if (/\bajust\w*/i.test(msg)) contagens.ajuste++;
    if (/\bcorrig\w*|\bcorre[cç][aã]o\b/i.test(msg)) contagens.corrige++;
    if (/\bwip\b/i.test(msg)) contagens.wip++;
    if (/\b(test|teste|testes|testing|testando)\b/i.test(msg)) contagens.teste++;
    if (msg.trim().length <= 3 || /^(wip|teste|test|ajuste|ajustes|fix|ok|update|atualiza[cç][aã]o)$/i.test(msg.trim())) semMensagemReal++;
    const limpa = msg.replace(PREFIXO_CONVENCIONAL, "");
    for (const p of limpa.toLowerCase().match(/[a-zà-ÿ]{3,}/g) || []) {
      if (!IGNORADAS.has(p)) palavras.set(p, (palavras.get(p) || 0) + 1);
    }
    const chave = `${c.data}|${normalizarMensagem(msg)}`;
    const rep = repeticoesNoDia.get(chave) || 0;
    repeticoesNoDia.set(chave, rep + 1);
    candidatas.push({ msg, data: c.data, hora: c.relogio.slice(11, 16), pontos: pontuarDesespero(msg, c.hora, rep), horaNum: c.hora });
  }
  const total = commits.length;
  const datas = Object.keys(porDia).sort();
  const numeros = datas.map(numeroDoDia);
  let sequencia = { dias: total ? 1 : 0, inicio: datas[0] || null, fim: datas[0] || null };
  let pausa = { dias: 0, de: null, ate: null };
  let inicioAtual = 0;
  for (let i = 1; i < numeros.length; i++) {
    const salto = numeros[i] - numeros[i - 1];
    if (salto === 1) {
      const tamanho = i - inicioAtual + 1;
      if (tamanho > sequencia.dias) sequencia = { dias: tamanho, inicio: datas[inicioAtual], fim: datas[i] };
    } else {
      inicioAtual = i;
      if (salto - 1 > pausa.dias) pausa = { dias: salto - 1, de: dataDoNumero(numeros[i - 1] + 1), ate: dataDoNumero(numeros[i] - 1) };
    }
  }
  let diaInsano = null;
  for (const d of datas) {
    if (!diaInsano || porDia[d] > diaInsano.commits || porDia[d] === diaInsano.commits && linhasPorDia[d] > diaInsano.linhas) {
      const h = horariosPorDia[d].slice().sort();
      diaInsano = { data: d, commits: porDia[d], primeiro: h[0], ultimo: h[h.length - 1], linhas: linhasPorDia[d] };
    }
  }
  const ordenadasPorDia = Object.values(porDia).sort((a, b) => b - a);
  const top10 = ordenadasPorDia.slice(0, 10).reduce((a, b) => a + b, 0);
  const madrugada = horas.slice(0, 6).reduce((a, b) => a + b, 0);
  const manhaCedo = horas.slice(5, 8).reduce((a, b) => a + b, 0);
  const fimDeSemana = semana[0] + semana[6];
  let expediente = 0;
  for (const c of commits) {
    const dow = diaDaSemana(c.data);
    if (dow >= 1 && dow <= 5 && c.hora >= 9 && c.hora < 18) expediente++;
  }
  const somaLang = [...idiomas.values()].reduce((a, b) => a + b, 0) || 1;
  const topLang = topN(idiomas, 6).map(([n, linhas]) => ({ nome: n, linhas, pct: linhas / somaLang }));
  let desesperadas = candidatas.filter((c) => c.pontos >= 3).sort((a, b) => b.pontos - a.pontos || (a.data < b.data ? 1 : -1)).slice(0, 5);
  let tipoMensagem = "desespero";
  if (!desesperadas.length) {
    tipoMensagem = "curta";
    desesperadas = candidatas.filter((c) => c.msg.trim().length > 0).sort((a, b) => a.msg.trim().length - b.msg.trim().length || b.horaNum - a.horaNum).slice(0, 5);
  }
  const linhasConhecidas = linhasAdd + linhasDel > 0;
  const s = {
    ano,
    nome,
    usuario,
    fonte,
    linhasConhecidas,
    estrelas,
    total,
    dias: datas.length,
    nRepos: porRepo.size,
    repos: topN(porRepo, 8).map(([n, c]) => ({ nome: n, commits: c })),
    primeiro: datas[0] || null,
    ultimo: datas[datas.length - 1] || null,
    horas,
    semana,
    meses,
    porDia,
    madrugada,
    madrugadaPct: total ? madrugada / total : 0,
    manhaCedoPct: total ? manhaCedo / total : 0,
    fimDeSemana,
    fimDeSemanaPct: total ? fimDeSemana / total : 0,
    expedientePct: total ? expediente / total : 0,
    horaCampea: maiorIndice(horas),
    semanaCampea: maiorIndice(semana),
    mesCampeao: maiorIndice(meses),
    linhasAdd,
    linhasDel,
    sequencia,
    pausa,
    diaInsano,
    idiomas: topLang,
    palavras: topN(palavras, 8).map(([palavra, n]) => ({ palavra, n })),
    contagens,
    semMensagemReal,
    desesperadas: desesperadas.map(({ msg, data, hora, pontos }) => ({ msg, data, hora, pontos })),
    tipoMensagem,
    sextou,
    sextaMaisTarde: sextaMaisTarde ? { data: sextaMaisTarde.data, hora: sextaMaisTarde.hora } : null,
    feriados: topN(noFeriado, 5).map(([nome2, n]) => ({ nome: nome2, n })),
    feriadoTotal: [...noFeriado.values()].reduce((a, b) => a + b, 0),
    almoco,
    tipos,
    maiorCommit: linhasConhecidas ? maiorCommit : null,
    mediaPorDiaAtivo: datas.length ? total / datas.length : 0,
    top10Pct: total ? top10 / total : 0,
    diasNoAno: diasNoAno(ano)
  };
  return { ...s, persona: arquetipo(s) };
}

// src/core/projetos.ts
var MESES2 = ["janeiro", "fevereiro", "mar\xE7o", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
var curto = (nome) => nome.split("/").pop() || nome;
var dataBR = (iso) => `${Number(iso.slice(8, 10))} de ${MESES2[Number(iso.slice(5, 7)) - 1]}`;
var dia2 = (iso) => Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1, Number(iso.slice(8, 10))) / 864e5;
var pct = (v) => `${Math.round(v * 100)}%`;
var CORRECAO = /\b(fix|fixes|fixed|hotfix|bug|bugfix|corrig|correç|conserta|arrum|ajuste urgente|revert)/i;
var plural = (n, um, varios) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;
function agrupar(commits, repos) {
  const mapa = /* @__PURE__ */ new Map();
  for (const c of commits) {
    const l = mapa.get(c.repo) ?? [];
    l.push(c);
    mapa.set(c.repo, l);
  }
  return [...mapa.entries()].map(([nome, lista]) => {
    const ordem = [...lista].sort((a, b) => a.relogio < b.relogio ? -1 : 1);
    const dias = [...new Set(ordem.map((c) => c.data))];
    const idiomas = /* @__PURE__ */ new Map();
    ordem.forEach((c) => Object.entries(c.idiomas).forEach(([k, v]) => idiomas.set(k, (idiomas.get(k) || 0) + (v || 1))));
    const principal = [...idiomas.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? repos.get(nome.toLowerCase())?.linguagem ?? null;
    return {
      nome,
      commits: ordem,
      dias,
      primeiro: ordem[0].data,
      ultimo: ordem[ordem.length - 1].data,
      fix: ordem.filter((c) => CORRECAO.test(c.msg)).length,
      noite: ordem.filter((c) => c.hora < 6).length,
      linguagem: principal
    };
  });
}
function analisarProjetos(commits, lista, ano, hoje) {
  const repos = new Map(lista.map((r) => [r.nome.toLowerCase(), r]));
  const ref = hoje.slice(0, 4) === String(ano) ? hoje : `${ano}-12-31`;
  const grupos = agrupar(commits, repos).filter((g) => !repos.get(g.nome.toLowerCase())?.fork);
  const info = (g) => repos.get(g.nome.toLowerCase());
  const usados = /* @__PURE__ */ new Set();
  const escolher = (candidatos, nota, montar) => {
    const g = candidatos.filter((x) => !usados.has(x.nome)).sort((a, b) => nota(b) - nota(a))[0];
    if (!g) return null;
    usados.add(g.nome);
    return montar(g);
  };
  const obraPrima = escolher(grupos, (g) => g.commits.length + g.dias.length * 2 + (info(g)?.estrelas || 0) * 3, (g) => {
    const estrelas = info(g)?.estrelas || 0;
    const meses = `${MESES2[Number(g.primeiro.slice(5, 7)) - 1]} a ${MESES2[Number(g.ultimo.slice(5, 7)) - 1]}`;
    return {
      nome: curto(g.nome),
      fato: `${plural(g.commits.length, "commit", "commits")} em ${plural(g.dias.length, "dia", "dias")}`,
      detalhe: g.primeiro.slice(5, 7) === g.ultimo.slice(5, 7) ? `Tudo em ${MESES2[Number(g.primeiro.slice(5, 7)) - 1]}. Intensidade de quem tinha prazo.` : `De ${meses}. ${estrelas >= 10 ? `E ainda levou ${plural(estrelas, "estrela", "estrelas")}.` : "O projeto que n\xE3o te deixou em paz."}`,
      estrelas,
      commits: g.commits.length,
      linguagem: g.linguagem
    };
  });
  const abandonado = escolher(
    grupos.filter((g) => {
      const criado = info(g)?.criado;
      return Boolean(criado && criado.startsWith(String(ano))) && g.commits.length <= 6 && dia2(g.ultimo) - dia2(g.primeiro) <= 7 && dia2(ref) - dia2(g.ultimo) >= 30;
    }),
    (g) => dia2(ref) - dia2(g.ultimo),
    (g) => ({
      nome: curto(g.nome),
      fato: `Criado em ${dataBR(info(g).criado)}`,
      detalhe: `${plural(g.commits.length, "commit", "commits")} em ${plural(dia2(g.ultimo) - dia2(g.primeiro) + 1, "dia", "dias")} e depois sil\xEAncio total. Algu\xE9m come\xE7ou e abandonou.`
    })
  );
  const obraParada = escolher(
    grupos.filter((g) => g.commits.length >= 5 && dia2(ref) - dia2(g.ultimo) >= 75),
    (g) => (dia2(ref) - dia2(g.ultimo)) * Math.log2(g.commits.length + 1),
    (g) => ({
      nome: curto(g.nome),
      fato: `\xDAltimo commit em ${dataBR(g.ultimo)}`,
      detalhe: `${plural(g.commits.length, "commit", "commits")} e depois ${plural(dia2(ref) - dia2(g.ultimo), "dia", "dias")} sem ningu\xE9m passar l\xE1. Placa na porta: obra embargada.`
    })
  );
  const pausa = (g) => {
    let maior = 0;
    let volta = g.dias[0];
    g.dias.slice(1).forEach((d, i) => {
      const p = dia2(d) - dia2(g.dias[i]);
      if (p > maior) {
        maior = p;
        volta = d;
      }
    });
    return { dias: maior, volta };
  };
  const fenix = escolher(
    grupos.filter((g) => g.dias.length >= 4 && pausa(g).dias >= 45),
    (g) => pausa(g).dias,
    (g) => ({ nome: curto(g.nome), fato: `${pausa(g).dias} dias parado`, detalhe: `Voltou das cinzas em ${dataBR(pausa(g).volta)}. Ningu\xE9m esperava, nem o pr\xF3prio reposit\xF3rio.` })
  );
  const bombeiro = escolher(
    grupos.filter((g) => g.commits.length >= 5 && g.fix / g.commits.length >= 0.3),
    (g) => g.fix / g.commits.length,
    (g) => ({ nome: curto(g.nome), fato: `${pct(g.fix / g.commits.length)} dos commits s\xE3o corre\xE7\xE3o`, detalhe: "Ali n\xE3o se desenvolve, se apaga inc\xEAndio. Traga o extintor." })
  );
  const coruja = escolher(
    grupos.filter((g) => g.commits.length >= 5 && g.noite / g.commits.length >= 0.25),
    (g) => g.noite / g.commits.length,
    (g) => ({ nome: curto(g.nome), fato: `${pct(g.noite / g.commits.length)} dos commits antes das 6h`, detalhe: "Esse projeto s\xF3 anda quando a casa dorme." })
  );
  const mortos = lista.filter((r) => !r.fork && r.ultimoPush && dia2(ref) - dia2(r.ultimoPush) > 365);
  const maisAntigo = mortos.sort((a, b) => a.ultimoPush < b.ultimoPush ? -1 : 1)[0];
  const cemiterio = mortos.length >= 2 ? { quantos: mortos.length, maisAntigo: maisAntigo ? curto(maisAntigo.nome) : null, anos: maisAntigo ? Math.floor((dia2(ref) - dia2(maisAntigo.ultimoPush)) / 365) : 0 } : null;
  const porLingua = /* @__PURE__ */ new Map();
  for (const g of grupos) {
    if (!g.linguagem) continue;
    const l = porLingua.get(g.linguagem) ?? { n: 0, fix: 0, ultimo: g.ultimo, primeiro: g.primeiro };
    l.n += g.commits.length;
    l.fix += g.fix;
    if (g.ultimo > l.ultimo) l.ultimo = g.ultimo;
    if (g.primeiro < l.primeiro) l.primeiro = g.primeiro;
    porLingua.set(g.linguagem, l);
  }
  const linguas = [...porLingua.entries()];
  const totalCommits = Math.max(1, linguas.reduce((a, [, l]) => a + l.n, 0));
  const amor = linguas.sort((a, b) => b[1].n - a[1].n)[0];
  const stackAmor = amor ? { nome: amor[0], fato: `${pct(amor[1].n / totalCommits)} dos commits`, detalhe: amor[1].n / totalCommits >= 0.7 ? "Monogamia de stack. Nem olha para os lados." : "O porto seguro de todo dia." } : null;
  const dor = linguas.filter(([nome, l]) => nome !== amor?.[0] && l.n >= 5).sort((a, b) => b[1].fix / b[1].n - a[1].fix / a[1].n)[0];
  const stackDor = dor && dor[1].fix / dor[1].n >= 0.2 ? { nome: dor[0], fato: `${pct(dor[1].fix / dor[1].n)} dos commits consertando algo`, detalhe: "Rela\xE7\xE3o complicada. Toda vez que mexe, quebra alguma coisa." } : null;
  const esquecida = linguas.filter(([nome, l]) => nome !== amor?.[0] && nome !== dor?.[0] && l.n >= 3 && dia2(ref) - dia2(l.ultimo) >= 120).sort((a, b) => b[1].n - a[1].n)[0];
  const stackEsquecida = esquecida ? { nome: esquecida[0], fato: `\xDAltimo commit em ${dataBR(esquecida[1].ultimo)}`, detalhe: "Foi bom enquanto durou. Ela ainda manda lembran\xE7as." } : null;
  return { obraPrima, obraParada, abandonado, fenix, bombeiro, coruja, cemiterio, stackAmor, stackDor, stackEsquecida };
}
function reposDaApi(lista) {
  return lista.map((r) => ({
    nome: r.full_name,
    linguagem: r.language,
    estrelas: r.stargazers_count || 0,
    fork: Boolean(r.fork),
    criado: r.created_at?.slice(0, 10) ?? null,
    ultimoPush: r.pushed_at?.slice(0, 10) ?? null,
    arquivado: Boolean(r.archived)
  }));
}

// servidor/comum.ts
var SITE = process.env.COMMITEI_SITE_URL || "https://joaocarpim.github.io/commitei/";
function anoPadrao() {
  const hoje = /* @__PURE__ */ new Date();
  return hoje.getUTCMonth() === 0 ? hoje.getUTCFullYear() - 1 : hoje.getUTCFullYear();
}
function lerAno(url) {
  const ano = Number(url.searchParams.get("ano"));
  return Number.isInteger(ano) && ano >= 2008 && ano <= anoPadrao() + 1 ? ano : anoPadrao();
}
function lerUsuario(url, nome = "u") {
  return usuarioValido(url.searchParams.get(nome) || "");
}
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
var memoria = /* @__PURE__ */ new Map();
var SEIS_HORAS = 6 * 3600 * 1e3;
function cliente() {
  const token = process.env.GITHUB_TOKEN;
  const buscar = (entrada, init = {}) => {
    const headers = new Headers(init.headers);
    if (token) headers.set("Authorization", `Bearer ${token}`);
    headers.set("User-Agent", "commitei");
    return fetch(entrada, { ...init, headers });
  };
  return new ClienteGithub(buscar);
}
async function fotoBase64(url) {
  try {
    const r = await fetch(`${url}${url.includes("?") ? "&" : "?"}s=320`);
    if (!r.ok) return null;
    const tipo = (r.headers.get("content-type") || "image/png").split(";")[0];
    if (!/^image\/(png|jpe?g|gif|webp)$/.test(tipo)) return null;
    const bytes = Buffer.from(await r.arrayBuffer());
    return `data:${tipo};base64,${bytes.toString("base64")}`;
  } catch {
    return null;
  }
}
async function obterPerfil(usuario, ano) {
  const chave = `perfil:v2:${usuario.toLowerCase()}:${ano}`;
  const local = memoria.get(chave);
  if (local && Date.now() - local.quando < SEIS_HORAS) return local.valor;
  const salvo = await redis([["GET", chave]]);
  if (salvo?.[0]) {
    const valor2 = JSON.parse(salvo[0]);
    memoria.set(chave, { quando: Date.now(), valor: valor2 });
    return valor2;
  }
  const c = cliente();
  const { perfil, repos } = await c.perfil(usuario);
  const [commits, foto] = await Promise.all([c.commits(perfil.usuario, ano), fotoBase64(perfil.avatar)]);
  if (commits.length) await c.linguagens(commits, repos);
  const stats = calcular(commits, { ano, nome: perfil.nome.split(/\s+/)[0], usuario: perfil.usuario, fonte: "github", estrelas: perfil.estrelas });
  stats.projetos = analisarProjetos(commits, reposDaApi(repos), ano, (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
  const valor = { stats, perfil, foto };
  memoria.set(chave, { quando: Date.now(), valor });
  await redis([["SET", chave, JSON.stringify(valor), "EX", 21600]]);
  return valor;
}

// servidor/png.ts
import { Resvg } from "@resvg/resvg-js";
import path from "node:path";
import { fileURLToPath } from "node:url";
var pasta = path.join(path.dirname(fileURLToPath(import.meta.url)), "fontes");
function svgParaPng(svg, largura) {
  const resvg = new Resvg(svg, {
    fitTo: { mode: "width", value: largura },
    font: {
      fontFiles: [path.join(pasta, "bricolage-500.ttf"), path.join(pasta, "bricolage-800.ttf")],
      loadSystemFonts: false,
      defaultFontFamily: "Bricolage Grotesque"
    }
  });
  return resvg.render().asPng();
}

// servidor/og.ts
async function GET(req) {
  const url = new URL(req.url);
  const ano = lerAno(url);
  try {
    let svg;
    const time = (url.searchParams.get("time") || "").split(",").map((u) => usuarioValido(u)).filter((u) => Boolean(u)).slice(0, 5);
    if (time.length >= 2) {
      const membros = [];
      for (const u of time) membros.push(await obterPerfil(u, ano));
      svg = ogTime(membros.map((m) => ({ stats: m.stats, avatar: m.foto })));
    } else {
      const a = lerUsuario(url);
      if (!a) return Response.redirect(new URL("/social.png", url).toString(), 302);
      const da = await obterPerfil(a, ano);
      const b = lerUsuario(url, "vs");
      if (b) {
        const db = await obterPerfil(b, ano);
        svg = ogVersus({ stats: da.stats, avatar: da.foto }, { stats: db.stats, avatar: db.foto });
      } else {
        svg = ogPerfil({ stats: da.stats, avatar: da.foto });
      }
    }
    return new Response(new Uint8Array(svgParaPng(svg, 1200)), {
      headers: { "content-type": "image/png", "cache-control": "public, s-maxage=21600, stale-while-revalidate=86400" }
    });
  } catch {
    return Response.redirect(new URL("/social.png", url).toString(), 302);
  }
}
export {
  GET
};
