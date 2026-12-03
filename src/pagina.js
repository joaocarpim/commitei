import { readFileSync } from 'node:fs';
import { cssDasFontes } from './fontes.js';

function fonte(nome) {
  return readFileSync(new URL(`./${nome}`, import.meta.url), 'utf8');
}

// render.js e datas.js são módulos; na página viram um bloco só, sem import/export.
export function codigoDosCartoes() {
  const semModulo = (codigo) => codigo.replace(/^import .*$/gm, '').replace(/^export /gm, '');
  return `const Commitei=(()=>{${semModulo(fonte('datas.js'))}\n${semModulo(fonte('render.js'))}\n${semModulo(fonte('musica.js'))}\nreturn {renderCartoes,formatarData,comporTrilha,resumoPublico,validarResumo};})();`;
}

export function json(dados) {
  return JSON.stringify(dados)
    .replace(/</g, '\\u003c')
    .replace(new RegExp(String.fromCharCode(0x2028), 'g'), '\\u2028')
    .replace(new RegExp(String.fromCharCode(0x2029), 'g'), '\\u2029');
}

export const CSP = "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; img-src blob: data:; font-src data:";

const ESTILO = `
:root{--tinta:#15152B;--fundo:#101024;--fundo2:#1A1A38;--linha:#34346A;--papel:#EEF1F6;--ouro:#FFC529;--cobalto:#2336F0;--rosa:#FF3E8E;--verde:#5BE49B}
*{box-sizing:border-box}
html{background:var(--fundo);color:var(--papel);font-family:'Bricolage Grotesque','Segoe UI','Helvetica Neue',Arial,sans-serif;font-weight:500;line-height:1.5}
body{margin:0}
body.travado{overflow:hidden}
.miolo{max-width:1240px;margin:0 auto;padding:0 clamp(16px,4vw,48px)}
.topo{display:flex;justify-content:space-between;align-items:center;padding:22px 0}
.marca{font-weight:800;font-size:22px;letter-spacing:-.01em}
.local{font-size:14px;font-weight:800;color:var(--verde);border:2px solid var(--verde);border-radius:999px;padding:4px 12px}
.heroi{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:40px;align-items:center;padding:24px 0 56px}
@media (max-width:860px){.heroi{grid-template-columns:1fr}}
h1{font-weight:800;font-size:clamp(46px,8vw,108px);line-height:.92;letter-spacing:-.04em;margin:0 0 20px}
h1 .ano{color:var(--ouro)}
.lead{font-size:clamp(18px,2vw,23px);max-width:40ch;margin:0 0 28px}
.botoes{display:flex;flex-wrap:wrap;gap:12px;align-items:center}
button{font:inherit;font-weight:800;cursor:pointer;border:0;border-radius:999px;padding:12px 22px;background:var(--ouro);color:var(--tinta)}
button.grande{font-size:20px;padding:16px 28px;display:inline-flex;gap:10px;align-items:center}
button.secundario{background:transparent;color:var(--papel);box-shadow:inset 0 0 0 2px var(--linha)}
button:hover:not(:disabled){filter:brightness(1.08)}
button:disabled{opacity:.55;cursor:progress}
button:focus-visible,input:focus-visible,select:focus-visible,label.arquivo:focus-within{outline:3px solid var(--ouro);outline-offset:3px}
.trilha{display:flex;gap:14px;align-items:center;margin:22px 0 0;padding:14px 18px;border-radius:18px;background:var(--fundo2);max-width:520px}
.trilha .onda{display:flex;gap:3px;align-items:flex-end;height:30px}
.trilha .onda i{display:block;width:5px;border-radius:3px;background:var(--rosa)}
.trilha strong{display:block;font-size:18px}
.trilha span{font-size:14px;opacity:.75}
.grafo{background:var(--fundo2);border-radius:28px;padding:22px 22px 14px}
.grafo svg{display:block;width:100%;height:auto}
.grafo p{font-size:14px;opacity:.7;margin:8px 4px 0}
.privado{border-left:4px solid var(--verde);padding:4px 0 4px 16px;max-width:68ch;margin:0 0 44px;font-size:16px}
.privado strong{color:var(--verde)}
h2{font-weight:800;font-size:clamp(28px,4vw,44px);letter-spacing:-.03em;line-height:1;margin:0 0 8px}
.sub{opacity:.75;margin:0 0 26px;max-width:62ch}
.painel{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:18px 26px;align-items:end;margin-bottom:34px}
.painel label{display:block;font-size:15px;margin-bottom:6px;opacity:.85}
.painel input[type=text],.painel select{width:100%;padding:12px 14px;border-radius:12px;border:2px solid var(--linha);background:var(--fundo2);color:var(--papel);font:inherit}
.marcar{display:flex;gap:10px;align-items:center;font-size:16px}
.marcar input{width:20px;height:20px;accent-color:var(--ouro)}
.dica{font-size:14px;opacity:.65;margin:6px 0 0}
.grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,270px),1fr));gap:34px 24px}
.cartao{margin:0}
.abrir{display:block;padding:0;background:none;border-radius:20px;overflow:hidden;width:100%;box-shadow:0 0 0 1px rgba(255,255,255,.1);transition:transform .2s}
.abrir:hover{transform:translateY(-4px)}
.abrir svg{display:block;width:100%;height:auto}
figcaption{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px;font-size:15px}
.acoes{display:flex;gap:8px}
.acoes button{padding:7px 14px;font-size:14px}
.versus{margin:80px 0 0;padding:clamp(24px,4vw,44px);border-radius:28px;background:linear-gradient(135deg,#6D3BF2,#2336F0)}
.versus .botoes{margin-top:10px}
label.arquivo{display:inline-block;font-weight:800;border-radius:999px;padding:12px 22px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.6);cursor:pointer}
label.arquivo input{position:absolute;opacity:0;width:1px;height:1px}
#versus-estado{margin:14px 0 0;font-weight:800;color:var(--ouro);min-height:1.5em}
#aviso{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:var(--ouro);color:var(--tinta);font-weight:800;padding:10px 18px;border-radius:999px;z-index:60;max-width:90vw;text-align:center}
#aviso:empty{display:none}
footer{margin:72px 0 48px;opacity:.6;font-size:14px;max-width:72ch}
.vazio{font-size:24px;max-width:30ch}
#historia{position:fixed;inset:0;z-index:50;background:#08081a;display:grid;grid-template-rows:auto 1fr auto;padding:14px clamp(10px,3vw,28px) 18px}
#historia[hidden]{display:none}
#barras{display:flex;gap:5px;max-width:560px;width:100%;margin:0 auto 12px}
.barra{flex:1;height:5px;border-radius:3px;background:rgba(255,255,255,.22);overflow:hidden}
.cheio{display:block;height:100%;background:#fff}
.meio{position:relative;display:grid;place-items:center;min-height:0}
#palco{height:100%;max-height:calc(100vh - 150px);aspect-ratio:4/5;max-width:100%}
.h-cartao{width:100%;height:100%;border-radius:22px;overflow:hidden;box-shadow:0 30px 80px -20px rgba(0,0,0,.7)}
.h-cartao svg{display:block;width:100%;height:100%}
.h-cartao.entrar{animation:entrar .42s cubic-bezier(.2,.8,.2,1)}
@keyframes entrar{from{opacity:0;transform:scale(.94) translateY(10px)}to{opacity:1;transform:none}}
.toque{position:absolute;top:0;bottom:0;width:50%;background:transparent;border-radius:0;padding:0}
.toque:hover{filter:none}
#h-ant{left:0;cursor:w-resize}
#h-prox{right:0;cursor:e-resize}
.controles{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:14px}
.controles button{padding:9px 18px;font-size:15px}
.creditos{text-align:center;font-size:13px;opacity:.6;margin:10px 0 0}
`;

// Um "git log --graph" do ano: cada bolinha é um mês, a ramificação marca a maior sequência.
function grafo(s) {
  const W = 560;
  const H = 230;
  const x0 = 34;
  const passo = (W - x0 * 2) / 11;
  const yMain = 150;
  const max = Math.max(1, ...s.meses);
  const ini = s.sequencia.inicio ? Number(s.sequencia.inicio.slice(5, 7)) - 1 : 0;
  const fim = s.sequencia.fim ? Number(s.sequencia.fim.slice(5, 7)) - 1 : 0;
  let svg = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Gráfico de commits por mês, no estilo git log">`;
  svg += `<line x1="${x0}" y1="${yMain}" x2="${W - x0}" y2="${yMain}" stroke="#4F61F6" stroke-width="6" stroke-linecap="round"/>`;
  if (s.sequencia.dias > 1) {
    let xa = x0 + ini * passo;
    let xb = x0 + fim * passo;
    if (xb - xa < 140) { const c = (xa + xb) / 2; xa = Math.max(x0, c - 70); xb = Math.min(W - x0, c + 70); }
    svg += `<path d="M${xa} ${yMain} C${xa + 30} ${yMain - 70} ${xa + 30} ${yMain - 70} ${xa + 60} ${yMain - 70} L${xb - 60} ${yMain - 70} C${xb - 30} ${yMain - 70} ${xb - 30} ${yMain - 70} ${xb} ${yMain}" fill="none" stroke="#FF3E8E" stroke-width="6" stroke-linecap="round"/>`;
    svg += `<text x="${(xa + xb) / 2}" y="${yMain - 86}" fill="#FF3E8E" font-size="15" font-weight="800" text-anchor="middle">sequência de ${s.sequencia.dias} dias</text>`;
  }
  const nomes = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  s.meses.forEach((n, i) => {
    const x = x0 + i * passo;
    const r = n ? 7 + (n / max) * 15 : 5;
    svg += `<circle cx="${x}" cy="${yMain}" r="${r}" fill="${n === max ? '#FFC529' : n ? '#EEF1F6' : '#101024'}" stroke="${n ? 'none' : '#4F61F6'}" stroke-width="3"/>`;
    svg += `<text x="${x}" y="${yMain + 54}" fill="#EEF1F6" opacity=".7" font-size="15" text-anchor="middle">${nomes[i]}</text>`;
    if (n === max) svg += `<text x="${x}" y="${yMain + 78}" fill="#FFC529" font-size="15" font-weight="800" text-anchor="middle">${n}</text>`;
  });
  return svg + '</svg>';
}

export function montarPagina(stats, { nome = stats.nome, amigo = null } = {}) {
  const dados = { ...stats, nome, amigo };
  const vazio = !stats.total;
  const titulo = `Seu ${stats.ano} em commits`;
  const resumo = vazio
    ? `Não achei commits seus em ${stats.ano}.`
    : `${stats.total.toLocaleString('pt-BR')} commits em ${stats.nRepos} ${stats.nRepos === 1 ? 'projeto' : 'projetos'}. Assista como história, com uma trilha feita a partir dos seus commits, e escolha os cartões para postar.`;
  const onda = [10, 22, 14, 28, 18, 26, 12, 20, 30, 16].map((h) => `<i style="height:${h}px"></i>`).join('');
  return `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex">
<title>${titulo} | commitei</title>
<style id="fontes">${cssDasFontes()}</style>
<style>${ESTILO}</style>
</head>
<body>
<div class="miolo">
<div class="topo"><span class="marca">commitei</span><span class="local">100% na sua máquina</span></div>
${vazio ? `<h1>${titulo}</h1><p class="lead">${resumo}</p><p class="vazio">Confira o ano (<code>--ano</code>) e os e-mails (<code>--eu</code>) que o commitei usou.</p>` : `
<section class="heroi">
  <div>
    <h1>Seu <span class="ano">${stats.ano}</span> em commits</h1>
    <p class="lead">${resumo}</p>
    <div class="botoes">
      <button id="assistir" class="grande" type="button">▶ Assistir com trilha</button>
      <button id="assistir-mudo" class="secundario" type="button">Assistir sem som</button>
    </div>
    <div class="trilha"><div class="onda" aria-hidden="true">${onda}</div><div><strong id="trilha-nome"></strong><span id="trilha-info"></span></div><button id="baixar-trilha" class="secundario" type="button">Baixar WAV</button></div>
  </div>
  <div class="grafo">${grafo(stats)}<p>Cada bolinha é um mês do seu ano. A trilha segue o mesmo desenho: cada compasso é um mês e cada nota, commits daquele mês.</p></div>
</section>
<p class="privado"><strong>Nada saiu daqui.</strong> A página não faz nenhuma requisição à internet: o cabeçalho de segurança dela proíbe, e a música é sintetizada no seu navegador.</p>

<h2>Os cartões</h2>
<p class="sub"><span id="contagem"></span>, em 1080×1350, o formato de post do LinkedIn e do Instagram. Clique em um para ver em tela cheia.</p>
<div class="painel">
  <div><label for="nome">Seu nome no cartão</label><input id="nome" type="text" maxlength="40" autocomplete="off" placeholder="Opcional"></div>
  <div id="bloco-mensagem"><label for="mensagem">Mensagem do cartão de desespero</label><select id="mensagem"></select><p class="dica">Confira antes de postar: pode ter nome de cliente ou de projeto.</p></div>
  <label class="marcar"><input id="repos" type="checkbox"> Mostrar o projeto mais ativo</label>
  <div><button id="baixar-todos" type="button">Baixar todos (PNG)</button></div>
</div>
<div id="grade" class="grade"></div>

<section class="versus">
  <h2>Versus, sem mandar nada para ninguém</h2>
  <p class="sub">Baixe a sua figurinha e mande para um amigo. Ela tem só números e o seu nome, sem mensagens e sem nomes de projeto. Carregue a figurinha dele aqui para ganhar um cartão de versus.</p>
  <div class="botoes">
    <button id="baixar-figurinha" type="button">Baixar minha figurinha</button>
    <label class="arquivo">Carregar figurinha do amigo<input id="carregar-figurinha" type="file" accept="application/json,.json"></label>
  </div>
  <p id="versus-estado" role="status"></p>
</section>

<footer>Feito com commitei, de código aberto. Os cartões e a trilha são gerados a partir do git da sua máquina. Fonte Bricolage Grotesque (SIL OFL).</footer>
`}
</div>
${vazio ? '' : `
<div id="historia" hidden role="dialog" aria-modal="true" aria-label="Seu ano, cartão por cartão">
  <div id="barras" aria-hidden="true"></div>
  <div class="meio"><div id="palco"></div><button id="h-ant" class="toque" type="button" aria-label="Cartão anterior"></button><button id="h-prox" class="toque" type="button" aria-label="Próximo cartão"></button></div>
  <div>
    <div class="controles">
      <button id="h-pausar" type="button" class="secundario">Pausar</button>
      <button id="h-som" type="button" class="secundario">Com trilha</button>
      <button id="h-baixar" type="button">Baixar este</button>
      <button id="h-fechar" type="button" class="secundario">Fechar</button>
    </div>
    <p class="creditos">Use as setas, espaço para pausar e Esc para sair.</p>
  </div>
</div>
<div id="aviso" role="status" aria-live="polite"></div>`}
<script id="dados" type="application/json">${json(dados)}</script>
${vazio ? '' : `<script>${codigoDosCartoes()}\nconst FONTES_CSS=document.getElementById('fontes').textContent;\n${fonte('cliente.js')}</script>`}
</body>
</html>
`;
}
