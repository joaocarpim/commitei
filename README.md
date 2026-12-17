<div align="center">

# commitei

**O Wrapped do seu ano de código, em português.**

Digite o seu @ do GitHub e o seu ano abre em tela cheia: cartões um por um, uma estrela que reage a cada número, uma trilha musical composta com os seus próprios commits e um final animado que vira vídeo para postar. Desafie um amigo ou junte o squad numa corrida espacial.

### [Abrir o commitei →](https://joaocarpim.github.io/commitei/)

[![ci](https://github.com/joaocarpim/commitei/actions/workflows/ci.yml/badge.svg)](https://github.com/joaocarpim/commitei/actions/workflows/ci.yml)
[![site](https://github.com/joaocarpim/commitei/actions/workflows/site.yml/badge.svg)](https://joaocarpim.github.io/commitei/)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-2336F0)
![licença](https://img.shields.io/badge/licen%C3%A7a-MIT-FFC529)

<img src="docs/historia.gif" width="300" alt="Os cartões do commitei passando um por um">

</div>

---

<img src="docs/pagina.png" alt="Página inicial do commitei: título Seu ano em commits, campo para o usuário do GitHub e um baralho de cartões animado">

## Como funciona

1. Abra **[joaocarpim.github.io/commitei](https://joaocarpim.github.io/commitei/)**.
2. Digite o seu usuário do GitHub e clique em **Abrir meu 2026**.
3. A história abre em tela cheia. No final, baixe o vídeo com a trilha ou os cartões em PNG e poste.

Sem login e sem cadastro: o commitei só usa o que já é público no GitHub. O seu navegador consulta a API direto, e o [servidor](#servidor-vercel), quando ligado, só adiciona cache e prévias. Veja a [página de privacidade](https://joaocarpim.github.io/commitei/privacidade.html).

Para compartilhar, o link já abre no resultado:

```
https://joaocarpim.github.io/commitei/?u=seu-usuario
https://joaocarpim.github.io/commitei/?u=voce&vs=amigo
https://joaocarpim.github.io/commitei/?time=ana,bia,caio
```

Com o [servidor](#servidor-vercel) ligado, o botão **Copiar link** gera um endereço curto cuja prévia mostra o seu resultado.

## O que você ganha

<img src="docs/cartoes.png" alt="Oito cartões de exemplo: capa, horário, deploy na sexta, feriados, palavras, linguagens, mensagem e perfil">

<sub>Cartões de exemplo, com dados inventados (botão "Ver um exemplo" no site).</sub>

**Até 21 cartões em 1080×1350**, o tamanho de post do LinkedIn e do Instagram:

| Cartão | O que mostra |
| --- | --- |
| Capa e total | Commits, dias ativos e quanto do ano você commitou |
| Hora favorita | O seu horário campeão e quantos commits saíram depois da meia-noite |
| Calendário | O ano dia a dia e o seu dia da semana |
| Maior sequência | Dias seguidos com commit e a maior pausa |
| Dia mais insano | O dia com mais commits, do primeiro ao último horário |
| **Deploy na sexta** | Commits na sexta depois das 16h, com o push mais tarde num terminal |
| **Commitou no feriado** | Tiradentes, Carnaval, Finados… com a Páscoa calculada para cada ano |
| Palavras favoritas | Quantas vezes você escreveu "fix" e "ajuste" |
| **Criou ou consertou** | Se o seu ano foi de construir ou de apagar incêndio |
| Linguagens | Pela linguagem principal de cada repositório |
| Mensagem mais desesperada | Aquele "agora vai!!!" das duas da manhã |
| Perfil | A Coruja, O Madrugador, O Plantonista, O Maratonista… |
| **A obra-prima do ano** | O projeto em que você mais trabalhou, com commits, linguagem e estrelas |
| **O canteiro de obras** | Obra parada, alguém começou e abandonou, a fênix, o bombeiro, o cemitério e o projeto coruja |
| **Stack: amor e ódio** | A stack do coração, a da dor de cabeça e a esquecida |
| Classificação, conquistas e signo | Veja abaixo |

## Projetos do ano, com humor

A partir dos repositórios públicos, o commitei lê como foi cada projeto e dá um nome para ele:

- **A obra-prima:** onde você mais trabalhou, com peso para as estrelas.
- **Obra parada:** teve trabalho de verdade e ninguém passa lá faz meses. *Placa na porta: obra embargada.*
- **Alguém começou e abandonou:** criado no ano, poucos commits na primeira semana e depois silêncio total.
- **A fênix:** ficou mais de 45 dias parado e voltou das cinzas.
- **O bombeiro:** o projeto em que quase tudo é correção. *Traga o extintor.*
- **O cemitério:** quantos repositórios estão sem push há mais de um ano. *Que descansem em paz.*
- **O projeto coruja:** o que só anda de madrugada.
- **Stack de amor e ódio:** a linguagem do coração, a que mais te deu conserto e a que você largou no meio do ano.

Um projeto nunca aparece em dois títulos, e forks não entram. No duelo, a leitura vira três cartões frente a frente: obra-prima contra obra-prima, quem tem mais obra parada e stack contra stack.

## A estrela que reage

Enquanto os cartões passam, a estrela do commitei comenta cada um, com uma expressão e um som para cada situação:

| Expressão | Quando aparece | Som |
| --- | --- | --- |
| Chorando | obra parada, commit no feriado, mensagem desesperada | um "buáá" tremido |
| Triste | poucos commits, um carregando o time | um "óóun" em tom menor |
| Com raiva | deploy na sexta, madrugada demais, stack que só quebra | um rosnado com vapor |
| Feliz | bom ritmo, empate apertado | um "plim-plim" |
| Muito feliz | ano produtivo, vitória clara | um arpejo com brilho |
| **Lendária** | ano absurdo, atropelo no duelo, o pódio | óculos escuros, um conversível, buzina e acorde de vitória |

Em telas largas, ela fica grande ao lado do cartão; no celular, logo abaixo. Ela flutua, pisca e gira quando muda de humor. O som só toca com o som ligado, e quem usa "reduzir animações" no sistema vê a estrela parada. A estrela é um desenho próprio do commitei.

## Música do começo ao fim

O site tem trilha sonora: ela começa no primeiro clique ou tecla (os navegadores não deixam um site tocar som antes disso) e segue tocando enquanto você navega, com um botão para desligar. A página inteira se mexe no ritmo: a grade de contribuições, o baralho de cartões e a partitura pulsam a cada bumbo, e a rolagem desloca o fundo, entorta a esteira de cartões e revela as seções.

## Modo história, com trilha própria

<img src="docs/modo-historia.png" alt="Modo história: cartão de deploy na sexta em tela cheia, com barras de progresso e controles">

Assim que você clica em analisar, a história abre em tela cheia: os cartões passam como stories, trocando a cada dois compassos da música, e terminam num final animado no estilo da retrospectiva do Spotify, com a sua foto, os números contando e o seu perfil. A trilha é composta no seu navegador a partir dos seus números:

- **Cada compasso é um mês.** Mês cheio vira oito notas; mês parado fica só no acorde.
- **O horário vira melodia.** Commit à noite canta uma oitava acima.
- **O perfil vira estilo.** Progressões de pop nostálgico entre 100 e 132 bpm, com bumbo em todos os tempos, palmas, baixo pulsando e arpejo com eco de synth. A Coruja toca *synthwave de madrugada* em lá menor; O Maratonista, *sprint sem fim* em mi maior.
- **Mesmos dados, mesma música.** Dá para baixar em WAV e usar no vídeo do post.

## Versus

<img src="docs/versus.png" alt="Nove cartões de versus entre dois perfis: capa, commits, dias ativos, sequência, relógio biológico, deploy na sexta, estrelas, estilo de jogo e resultado">

Digite dois perfis em **Quem levou o ano?**, ou use **Desafie alguém** no final da sua história. São até doze cartões frente a frente, com a foto dos dois: capa, commits, dias ativos, maior sequência, relógio biológico, deploy na sexta, estrelas, obra-prima contra obra-prima, quem tem mais obra parada, stack contra stack, estilo de jogo e o resultado.

O final começa com uma **corrida espacial**: os dois decolam em foguetes com a própria foto, o perdedor fica sem combustível em Marte e cai, e o vencedor segue até a galáxia. Depois vem o placar subindo categoria por categoria e a coroa caindo na cabeça de quem venceu. Em caso de empate, os dois chegam juntos.

<img src="docs/final-versus.png" width="420" alt="Final animado do versus: as duas fotos, coroa no vencedor, placar por categoria e painel para baixar o vídeo">

## Vídeo para postar

No fim de cada história (perfil, versus ou squad) tem o botão **Baixar vídeo**: os cartões passam com transição, o final animado fecha, e a trilha toca por baixo. O vídeo é gravado no seu navegador, em tempo real, em MP4 (H.264) 1080×1350 quando o navegador permite, ou em WebM.

## Classificação, conquistas e signo

- **Sua classificação:** cada ano vira pontos de experiência (commits, dias ativos, sequência, conquistas e repositórios) e um nível, de *Estagiário do Commit* a *Mito do Merge*. O cartão mostra a escada inteira e quanto falta para o próximo degrau.
- **Missões:** no final da história, a aba **Minha ficha** traz missões concretas para subir de nível no ano seguinte ("commitar em mais 110 dias diferentes", "fazer uma sequência de 30 dias"). Você marca as que topa cumprir, e elas ficam salvas no navegador.
- **16 conquistas:** *Papai Noel do código* (commit no Natal), *Sem medo da sexta*, *Bombeiro* (30% de "fix"), *Segunda? Não conheço*… As bloqueadas mostram como destravar.
- **Signo dev:** um horóscopo de brincadeira a partir do seu horário favorito, com ascendente no seu dia da semana, lua na sua linguagem e previsão para o ano seguinte.
- **Você na comunidade:** com o servidor ligado, um cartão mostra em quanto você está à frente de quem já passou pelo commitei ("top 9% em maior sequência").

## Squad

Em **Quem é o MVP do time?**, coloque de 2 a 5 perfis (ou cole vários @ separados por vírgula no primeiro campo). São dez cartões: capa, o time em números, quem carrega o time, o relógio do time, o ano mês a mês, as linguagens do time, cada um no seu papel (a coruja, o maratonista, a metralhadora…), campeões de cada categoria, pódio e classificação final.

O final é uma **corrida espacial**: cada pessoa voa num foguete com a própria foto pelo céu, atmosfera, Lua, Marte e galáxia. O combustível segue a colocação: o último lugar apaga primeiro e cai, um painel mostra quem ficou pelo caminho e onde, e o último foguete que sobra chega à galáxia e abre o pódio com a coroa para o MVP. As pistas são embaralhadas, para a posição na tela não entregar o resultado.

## Cartões interativos

Na história, todo cartão se monta em sequência e os números contam do zero. Segure para pausar, como nos stories, e toque duas vezes para comemorar (ou aperte **C**). E tem alguns segredos escondidos pelo site.

## Servidor (Vercel)

O site funciona sozinho, direto na API do GitHub. Com o servidor na Vercel ligado, ele ganha:

- **Prévia do link com o resultado:** `/u/usuario`, `/vs/a/b` e `/time/a,b,c` mostram no LinkedIn e no WhatsApp a imagem do resultado da pessoa, e levam para o site.
- **Selo para o README:** `/selo/usuario` gera um cartão SVG para colar no perfil do GitHub (o botão **Selo para o README** já copia o Markdown).
- **Cache compartilhado:** cada perfil é buscado uma vez a cada 6 horas, já com a leitura de projetos, e fica pronto para todo mundo.
- **Comunidade:** posição em relação a quem já usou o commitei (precisa do Redis).

### Como ligar

1. Em [vercel.com](https://vercel.com), entre com o GitHub, clique em **Add New → Project** e importe `joaocarpim/commitei`. As configurações já estão no `vercel.json`; é só clicar em **Deploy**.
2. Em **Settings → Environment Variables** do projeto na Vercel, crie `GITHUB_TOKEN` com um token *fine-grained* do GitHub com acesso só de leitura a repositórios públicos. O token fica só na Vercel.
3. Opcional, para o cartão da comunidade: em **Storage**, conecte um banco **Upstash for Redis** (plano grátis) ao projeto. As variáveis são criadas sozinhas.
4. No GitHub, em **Settings → Secrets and variables → Actions → Variables**, crie `COMMITEI_API_URL` com o endereço do projeto na Vercel (por exemplo, `https://commitei.vercel.app`) e rode o workflow **site** de novo.

A Vercel publica de novo a cada push na `main`. O código do servidor fica em `servidor/` e é empacotado em `api/` com `npm run api`.

## Limites, sem letra miúda

- Entram só **commits públicos** que o GitHub associa ao seu perfil, na branch principal de cada repositório. Merges não contam.
- O GitHub permite **10 buscas por minuto** e 1.000 resultados por busca. Perfis com muitos commits levam mais tempo, e o site espera a liberação sozinho, com contagem regressiva.
- A linguagem vem do repositório, e não das linhas alteradas.
- A leitura de projetos usa só repositórios públicos que são seus (sem forks). Repositórios privados não entram, de ninguém.
- O vídeo é gravado em tempo real: deixe a aba aberta até terminar (de 30 a 45 segundos).
- O horário é o relógio gravado em cada commit: quem commitou às 23h em Tóquio aparece como 23h.
- Os feriados seguem o calendário nacional, mais Carnaval e Corpus Christi. Consciência Negra entra a partir de 2024.
- A "mensagem mais desesperada", o "criou ou consertou" e os perfis são regras simples, sem IA.
- **Confira antes de postar:** os cartões de palavras e de mensagem usam texto real dos seus commits. Dá para trocar a mensagem ou esconder o cartão.

## Desenvolvimento

TypeScript estrito, Vite e Vitest. O site não tem dependências de execução; o servidor usa `@resvg/resvg-js` para gerar as imagens.

```bash
git clone https://github.com/joaocarpim/commitei
cd commitei
npm install
npm run dev        # site local
npm test           # testes (um deles usa xmllint)
npm run build      # gera dist/
```

| Pasta | Papel |
| --- | --- |
| `src/core` | Estatísticas, leitura de projetos, humor da estrela, conquistas, nível, signo, cartões de perfil, versus e time em SVG, prévias e selo, composição da trilha (sem DOM) |
| `src/dados` | Cliente da API do GitHub (paginação, cota e limite secundário) |
| `src/ui` | Síntese do som e da voz da estrela, desenho da estrela, modo história, finais animados em canvas (com a corrida espacial), vídeo e PNG |
| `servidor/` | Funções da Vercel: perfil com cache, prévia PNG, selo SVG, página de compartilhar e comunidade |
| `api/` | O servidor empacotado (gerado por `npm run api`; não edite) |
| `src/main.ts` | A página |

Fluxo de branches: o trabalho entra em `develop`, e a `main` recebe o que vai para o ar. Cada push na `main` publica o site na branch `gh-pages`.

Ideias e correções são bem-vindas em [issues](https://github.com/joaocarpim/commitei/issues).

## Licença

MIT. Fonte [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), SIL Open Font License (veja `src/fontes/OFL.txt`). Não é afiliado ao GitHub.

<div align="center">

Feito por [João Carpim](https://github.com/joaocarpim). Se o commitei te fez rir do seu próprio ano, deixa uma ⭐.

</div>
