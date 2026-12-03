// Gera site/index.html com cartões de exemplo (dados inventados): node scripts/site.js
import { mkdirSync, writeFileSync } from 'node:fs';
import { calcular } from '../src/stats.js';
import { commitsDeDemonstracao } from '../src/demo.js';
import { renderCartoes } from '../src/render.js';
import { cssDasFontes } from '../src/fontes.js';
import { CSP } from '../src/pagina.js';

const stats = calcular(commitsDeDemonstracao(2026), { ano: 2026, nome: 'Ana' });
const cartoes = renderCartoes(stats);
const URL_SITE = 'https://joaocarpim.github.io/commitei/';
const URL_REPO = 'https://github.com/joaocarpim/commitei';
const CSP_SITE = CSP.replace("img-src blob: data:", 'img-src data:');

const faixa = cartoes.map((c, i) =>
  `<figure class="cartao"><div role="img" aria-label="Cartão de exemplo ${i + 1}: ${c.titulo}">${c.svg}</div></figure>`).join('');

const html = `<!doctype html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="${CSP_SITE}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>commitei: o Wrapped do seu ano de código, na sua máquina</title>
<meta name="description" content="Um comando lê o git de todos os seus projetos, inclusive os privados da empresa, e gera cartões do seu ano para postar. Nada sai da sua máquina.">
<meta property="og:type" content="website">
<meta property="og:title" content="commitei: o Wrapped do seu ano de código">
<meta property="og:description" content="Roda na sua máquina, lê todos os seus repositórios (inclusive os privados) e gera cartões prontos para postar. npx commitei">
<meta property="og:image" content="${URL_SITE}social.png">
<meta property="og:url" content="${URL_SITE}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%232336F0'/%3E%3Cpath d='M16 40V24m10 16V18m10 22V28m10 12V22' stroke='%23FFC529' stroke-width='6' stroke-linecap='round'/%3E%3C/svg%3E">
<style>${cssDasFontes()}</style>
<style>
:root{--tinta:#15152B;--gelo:#EEF1F6;--cobalto:#2336F0;--ouro:#FFC529}
*{box-sizing:border-box}
html{background:var(--gelo);color:var(--tinta);font-family:'Bricolage Grotesque','Segoe UI','Helvetica Neue',Arial,sans-serif;font-weight:500;line-height:1.55;scroll-behavior:smooth}
body{margin:0}
.miolo{max-width:1120px;margin:0 auto;padding:0 clamp(18px,4vw,40px)}
header.topo{display:flex;justify-content:space-between;align-items:center;padding:22px 0}
.marca{font-weight:800;font-size:24px;letter-spacing:-.02em}
header.topo a{color:var(--tinta);font-weight:800;text-decoration:none;padding:8px 16px;border-radius:999px;box-shadow:inset 0 0 0 2px var(--tinta)}
a:focus-visible,button:focus-visible{outline:3px solid var(--cobalto);outline-offset:3px}
h1{font-weight:800;font-size:clamp(44px,8.6vw,112px);line-height:.94;letter-spacing:-.04em;margin:clamp(24px,5vw,56px) 0 24px;max-width:13ch}
h1 em{font-style:normal;color:var(--cobalto)}
.lead{font-size:clamp(19px,2.3vw,26px);max-width:44ch;margin:0 0 32px}
.comando{display:inline-flex;align-items:stretch;background:var(--tinta);color:#fff;border-radius:18px;overflow:hidden;max-width:100%}
.comando code{font:700 clamp(20px,3vw,30px) ui-monospace,'SF Mono',Menlo,Consolas,monospace;padding:16px 24px;white-space:nowrap;overflow-x:auto}
.comando button{font:inherit;font-weight:800;border:0;background:var(--ouro);color:var(--tinta);padding:0 24px;cursor:pointer;font-size:18px}
.comando button:hover{filter:brightness(1.06)}
.nota{font-size:15px;opacity:.75;margin:14px 0 0}
.faixa{display:flex;gap:20px;overflow-x:auto;scroll-snap-type:x mandatory;padding:48px clamp(18px,4vw,40px) 18px max(clamp(18px,4vw,40px),calc((100vw - 1120px)/2 + clamp(18px,4vw,40px)));margin-top:24px}
.cartao{flex:0 0 min(78vw,300px);margin:0;scroll-snap-align:start;border-radius:20px;overflow:hidden;box-shadow:0 18px 40px -18px rgba(21,21,43,.45)}
.cartao svg{display:block;width:100%;height:auto}
.legenda{font-size:15px;opacity:.7;padding:0 clamp(18px,4vw,40px);margin:8px 0 0}
section{padding:clamp(48px,8vw,96px) 0 0}
h2{font-weight:800;font-size:clamp(30px,5vw,52px);line-height:1;letter-spacing:-.03em;margin:0 0 20px;max-width:18ch}
.duas{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:28px 40px}
h3{font-size:22px;font-weight:800;margin:0 0 6px;letter-spacing:-.01em}
p{margin:0 0 12px;max-width:62ch}
code.inline,pre{font-family:ui-monospace,'SF Mono',Menlo,Consolas,monospace;font-size:.88em}
code.inline{background:#dde2ec;padding:2px 7px;border-radius:6px}
pre{background:var(--tinta);color:#EEF1F6;padding:18px 20px;border-radius:14px;overflow-x:auto;max-width:100%;line-height:1.6}
table{border-collapse:collapse;width:100%;max-width:880px;font-size:17px}
th,td{text-align:left;padding:12px 14px;border-bottom:2px solid #d3d9e6;vertical-align:top}
th{font-weight:800}
td:first-child{font-weight:800;width:34%}
footer{padding:72px 0 56px;font-size:15px;opacity:.75}
footer a{color:inherit}
</style>
</head>
<body>
<div class="miolo">
<header class="topo"><span class="marca">commitei</span><a href="${URL_REPO}">GitHub</a></header>
<h1>Seu ano em commits, <em>só na sua máquina.</em></h1>
<p class="lead">Um comando lê o git de todos os seus projetos, até os privados da empresa, e transforma o seu ano em cartões, uma história em tela cheia e uma trilha musical feita com os seus próprios commits.</p>
<div class="comando"><code id="cmd">npx commitei</code><button id="copiar" type="button">Copiar</button></div>
<p class="nota">Precisa de Node 18 ou mais novo e do git. Rode na pasta onde ficam seus projetos.</p>
</div>
<div class="faixa" tabindex="0" aria-label="Cartões de exemplo">${faixa}</div>
<p class="legenda">Cartões de exemplo, com dados inventados. Arraste para o lado.</p>

<div class="miolo">
<section>
<h2>Nada sai do seu computador</h2>
<div class="duas">
<div><h3>Só lê o <code class="inline">git log</code></h3><p>O commitei roda <code class="inline">git log</code> em cada repositório e faz as contas ali mesmo. Não pede conta, nem token, nem faz requisição de rede.</p></div>
<div><h3>A página proíbe a rede</h3><p>A página que ele gera traz um cabeçalho de segurança que bloqueia qualquer conexão. Você confere abrindo as ferramentas do navegador: a aba de rede fica vazia.</p></div>
<div><h3>Você decide o que aparece</h3><p>O cartão da mensagem mais desesperada mostra um commit seu de verdade. Dá para trocar a mensagem, esconder o cartão ou usar <code class="inline">--sem-mensagens</code>.</p></div>
</div>
</section>

<section>
<h2>Uma trilha feita com os seus commits</h2>
<div class="duas">
<div><h3>Cada compasso é um mês</h3><p>Mês cheio vira oito notas; mês parado fica só no acorde. Quem passou julho de férias ouve o silêncio no meio da música.</p></div>
<div><h3>O horário vira melodia</h3><p>A altura das notas vem das horas em que você commita. Quem trabalha de madrugada ganha uma melodia uma oitava acima.</p></div>
<div><h3>O perfil vira estilo</h3><p>A Coruja toca lo-fi em lá menor; O Maratonista, um sprint rápido em mi mixolídio. Toca no navegador e baixa em WAV para o vídeo do post.</p></div>
</div>
</section>

<section>
<h2>Feito para quem programa no Brasil</h2>
<div class="duas">
<div><h3>Deploy na sexta</h3><p>Quantos commits saíram na sexta depois das 16h, e o push mais tarde do ano num terminal.</p></div>
<div><h3>Commitou no feriado</h3><p>Tiradentes, Carnaval, Finados: o calendário nacional, com a Páscoa calculada para cada ano.</p></div>
<div><h3>Criou ou consertou</h3><p>Lê "fix", "corrige", "ajuste" e "adiciona" nas suas mensagens e diz se o seu ano foi de construir ou de apagar incêndio.</p></div>
<div><h3>Versus sem servidor</h3><p>Troque figurinhas (um JSON só com números) com um amigo e gere o cartão de quem levou o ano.</p></div>
</div>
</section>

<section>
<h2>Como a conta é feita</h2>
<div class="duas">
<div><h3>Vários projetos de uma vez</h3><p>Aponte para uma pasta com vários repositórios. Worktrees do mesmo projeto contam uma vez, e o mesmo commit não é somado duas vezes.</p></div>
<div><h3>Só o que é seu</h3><p>Conta commits dos seus e-mails de git, em branches e remotos, sem merges e sem o stash. Arquivos gerados (lockfiles, <code class="inline">dist</code>, minificados) ficam fora das linhas.</p></div>
<div><h3>Horário do jeito que você commitou</h3><p>A hora vem do relógio gravado em cada commit. Quem commitou 23h em Tóquio aparece como 23h.</p></div>
</div>
</section>

<section>
<h2>E os outros Wrapped?</h2>
<table>
<tr><th></th><th>Wrapped por usuário do GitHub</th><th>commitei</th></tr>
<tr><td>De onde vêm os dados</td><td>Da sua conta no GitHub</td><td>Do git na sua máquina</td></tr>
<tr><td>Projetos da empresa</td><td>Só se estiverem na sua conta e visíveis</td><td>Entram, se estiverem na pasta</td></tr>
<tr><td>Idioma</td><td>Em geral inglês</td><td>Português</td></tr>
<tr><td>Cadastro ou token</td><td>Depende do site</td><td>Nenhum</td></tr>
<tr><td>Comparar com amigo</td><td>Pelo site, com os dados públicos</td><td>Troca de figurinha local, só números</td></tr>
<tr><td>Formato</td><td>Uma página ou um cartão</td><td>História em tela cheia, trilha própria e 13 ou 14 cartões</td></tr>
</table>
<p class="nota">Existem também ferramentas locais, como o coderecap. O commitei foca em uma pasta com vários projetos, em português, e em cartões prontos para postar.</p>
</section>

<section>
<h2>Opções</h2>
<pre>npx commitei                       # a pasta atual, o ano atual
npx commitei ~/projetos            # outra pasta, com vários repositórios dentro
npx commitei --ano 2025            # outro ano
npx commitei --eu eu@empresa.com   # só commits desse e-mail (pode repetir)
npx commitei --sem-mensagens       # sem texto das suas mensagens
npx commitei --figurinha eu.json   # figurinha para um amigo
npx commitei --vs amigo.json       # cartão de versus
npx commitei --demo                # exemplo com dados inventados</pre>
</section>

<footer>
<p>Código aberto, licença MIT. <a href="${URL_REPO}">Repositório no GitHub</a>. Fonte Bricolage Grotesque (SIL OFL).</p>
<p>Quando um commit foi reescrito (rebase, amend), vale a data que ficou gravada nele. Commits com outro e-mail não entram: use <code class="inline">--eu</code>.</p>
</footer>
</div>
<script>
document.getElementById('copiar').addEventListener('click',function(e){
  var b=e.currentTarget;
  var fim=function(t){b.textContent=t;setTimeout(function(){b.textContent='Copiar'},1800)};
  try{navigator.clipboard.writeText(document.getElementById('cmd').textContent).then(function(){fim('Copiado')},function(){fim('Selecione e copie')})}catch(x){fim('Selecione e copie')}
});
</script>
</body>
</html>
`;

mkdirSync('site', { recursive: true });
writeFileSync('site/index.html', html);
writeFileSync('site/.nojekyll', '');
console.log(`site/index.html gravado (${Math.round(html.length / 1024)} KB)`);
