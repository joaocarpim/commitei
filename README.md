<div align="center">

# commitei

**O Wrapped do seu ano de código, em português.**

Digite o seu @ do GitHub e o seu ano abre em tela cheia: cartões um por um, uma trilha musical composta com os seus próprios commits e um final animado que vira vídeo para postar. Desafie um amigo e descubra quem levou o ano.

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

Sem login, sem cadastro e sem servidor: o seu navegador consulta a API pública do GitHub direto.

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

**Até 14 cartões em 1080×1350**, o tamanho de post do LinkedIn e do Instagram:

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

## Música do começo ao fim

O site tem trilha sonora: ela começa no primeiro clique ou tecla (os navegadores não deixam um site tocar som antes disso) e segue tocando enquanto você navega, com um botão flutuante para desligar. A página inteira se mexe no ritmo: a grade de contribuições, o baralho de cartões e a partitura pulsam a cada bumbo, e a rolagem desloca o fundo, inclina os cartões da esteira e revela as seções.

## Modo história, com trilha própria

<img src="docs/modo-historia.png" alt="Modo história: cartão de deploy na sexta em tela cheia, com barras de progresso e controles">

Assim que você clica em analisar, a história abre em tela cheia: os cartões passam como stories, trocando a cada dois compassos da música, e terminam num final animado no estilo da retrospectiva do Spotify, com a sua foto, os números contando e o seu perfil. A trilha é composta no seu navegador a partir dos seus números:

- **Cada compasso é um mês.** Mês cheio vira oito notas; mês parado fica só no acorde.
- **O horário vira melodia.** Commit à noite canta uma oitava acima.
- **O perfil vira estilo.** Progressões de pop nostálgico entre 100 e 132 bpm, com bumbo em todos os tempos, palmas, baixo pulsando e arpejo com eco de synth. A Coruja toca *synthwave de madrugada* em lá menor; O Maratonista, *sprint sem fim* em mi maior.
- **Mesmos dados, mesma música.** Dá para baixar em WAV e usar no vídeo do post.

## Versus

<img src="docs/versus.png" alt="Nove cartões de versus entre dois perfis: capa, commits, dias ativos, sequência, relógio biológico, deploy na sexta, estrelas, estilo de jogo e resultado">

Digite dois perfis em **Quem levou o ano?**, ou use **Desafie alguém** no final da sua história. São nove cartões frente a frente, com a foto dos dois: capa, commits, dias ativos, maior sequência, relógio biológico, deploy na sexta, estrelas, estilo de jogo e o resultado. O final animado mostra as fotos lado a lado, o placar subindo categoria por categoria e a coroa caindo na cabeça de quem venceu.

<img src="docs/final-versus.png" width="420" alt="Final animado do versus: as duas fotos, coroa no vencedor, placar por categoria e painel para baixar o vídeo">

## Vídeo para postar

No fim de cada história (perfil ou versus) tem o botão **Baixar vídeo**: os cartões passam com transição, o final animado fecha, e a trilha toca por baixo. O vídeo é gravado no seu navegador, em tempo real, em MP4 (H.264) 1080×1350 quando o navegador permite, ou em WebM.

## Classificação, conquistas e signo

- **Sua classificação:** cada ano vira pontos de experiência (commits, dias ativos, sequência, conquistas e repositórios) e um nível, de *Estagiário do Commit* a *Mito do Merge*. O cartão mostra a escada inteira e quanto falta para o próximo degrau.
- **Missões:** no final da história, a aba **Minha ficha** traz missões concretas para subir de nível no ano seguinte ("commitar em mais 110 dias diferentes", "fazer uma sequência de 30 dias"). Você marca as que topa cumprir, e elas ficam salvas no navegador.
- **16 conquistas:** *Papai Noel do código* (commit no Natal), *Sem medo da sexta*, *Bombeiro* (30% de "fix"), *Segunda? Não conheço*… As bloqueadas mostram como destravar.
- **Signo dev:** um horóscopo de brincadeira a partir do seu horário favorito, com ascendente no seu dia da semana, lua na sua linguagem e previsão para o ano seguinte.
- **Você na comunidade:** com o servidor ligado, um cartão mostra em quanto você está à frente de quem já passou pelo commitei ("top 9% em maior sequência").

## Ranking do time

Em **Quem é o MVP do time?**, coloque de 2 a 5 perfis: capa com todo mundo, campeões de cada categoria, pódio e classificação final, com um final animado em que os blocos do pódio sobem, as fotos caem em cima e a coroa vai para o MVP.

## Cartões interativos

Na história, todo cartão se monta em sequência e os números contam do zero. O cartão inclina seguindo o dedo ou o mouse. Segure para pausar, como nos stories, e toque duas vezes para comemorar (ou aperte **C**). E tem alguns segredos escondidos pelo site.

## Servidor (Vercel)

O site funciona sozinho, direto na API do GitHub. Com o servidor na Vercel ligado, ele ganha:

- **Prévia do link com o resultado:** `/u/usuario`, `/vs/a/b` e `/time/a,b,c` mostram no LinkedIn e no WhatsApp a imagem do resultado da pessoa, e levam para o site.
- **Selo para o README:** `/selo/usuario` gera um cartão SVG para colar no perfil do GitHub (o botão **Selo para o README** já copia o Markdown).
- **Cache compartilhado:** cada perfil é buscado uma vez a cada 6 horas e fica pronto para todo mundo.
- **Comunidade:** posição em relação a quem já usou o commitei (precisa do Redis).
- **Login opcional com o GitHub:** inclui os seus repositórios privados e os da sua organização, sem precisar de administrador. O GitHub pede leitura e escrita (OAuth com escopo `repo`), então o site avisa e pede confirmação antes; o commitei só lê. O token vive só na memória da página (nada em localStorage, sessionStorage, cookie ou endereço) e só vale para uma análise: ao terminar, ao dar F5 ou ao fechar a aba, o site pede ao GitHub para invalidá-lo e mostra um aviso explicando o motivo. Repositórios privados aparecem nos cartões como `privado-1`, sem o nome real.
- **Importar do computador, sem login:** um comando no terminal lê o `git log` dos repositórios clonados numa pasta, inclusive os da empresa, e gera um arquivo sem mensagens e sem código. O site lê o arquivo no navegador; nada dele vai para o servidor. Também serve para entrar num convite, marcado como "não verificado".
- **Duelo e squad com login:** o botão **Gerar link de convite com login** cria um link. Cada pessoa abre no próprio navegador, entra com o GitHub, e só os números do ano (sem nomes de repositórios privados e sem mensagens de commit) entram no convite. O servidor confere que os números são mesmo daquela conta e invalida o token no mesmo passo. Os convites expiram em 30 dias e precisam do Redis.

### Como ligar

1. Em [vercel.com](https://vercel.com), entre com o GitHub, clique em **Add New → Project** e importe `joaocarpim/commitei`. As configurações já estão no `vercel.json`; é só clicar em **Deploy**.
2. Em **Settings → Environment Variables** do projeto na Vercel, crie `GITHUB_TOKEN` com um token *fine-grained* do GitHub com acesso só de leitura a repositórios públicos. O token fica só na Vercel.
3. Opcional, para o cartão da comunidade: em **Storage**, conecte um banco **Upstash for Redis** (plano grátis) ao projeto. As variáveis são criadas sozinhas.
4. No GitHub, em **Settings → Secrets and variables → Actions → Variables**, crie `COMMITEI_API_URL` com o endereço do projeto na Vercel (por exemplo, `https://commitei.vercel.app`) e rode o workflow **site** de novo.

5. Opcional, para o login com o GitHub (só leitura): em **Settings → Developer settings → GitHub Apps → New GitHub App**:
   - *GitHub App name*: `commitei` (ou outro nome livre); *Homepage URL*: o endereço do site.
   - *Callback URL*: `https://SEU-PROJETO.vercel.app/api/entrar`. Marque **Expire user authorization tokens** e **Request user authorization (OAuth) during installation**.
   - *Webhook*: desmarque **Active**.
   - *Permissions → Repository permissions*: **Contents: Read-only** (Metadata fica Read-only sozinho). Nada em Organization ou Account permissions.
   - *Where can this GitHub App be installed?*: **Any account**.
   - Depois de criar, copie o **Client ID**, gere um **client secret** e anote o nome do app na URL (`github.com/apps/NOME`). Na Vercel, crie `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` e `GITHUB_APP_SLUG` (o NOME).

   Cada pessoa escolhe no GitHub quais repositórios o commitei pode ler, e repositórios de organizações podem precisar da aprovação de um administrador.
6. Opcional, **acesso amplo** para quem precisa de repositórios de uma organização que ainda não instalou o app: em **Settings → Developer settings → OAuth Apps → New OAuth App**, use a mesma *Authorization callback URL* (`https://SEU-PROJETO.vercel.app/api/entrar`). Na Vercel, crie `GITHUB_OAUTH_CLIENT_ID` e `GITHUB_OAUTH_CLIENT_SECRET`. Esse modo pede o escopo `repo` (leitura e escrita), então o site mostra um aviso e pede confirmação antes, e desfaz a autorização no fim da análise como no modo padrão.

A Vercel publica de novo a cada push na `main`. O código do servidor fica em `servidor/` e é empacotado em `api/` com `npm run api`.

## Limites, sem letra miúda

- Sem login, entram só **commits públicos** que o GitHub associa ao seu perfil, na branch principal de cada repositório. Merges não contam.
- Sem login, o GitHub permite **10 buscas por minuto** e 1.000 resultados por busca. Perfis com muitos commits levam mais tempo, e o site espera a liberação sozinho, com contagem regressiva.
- A linguagem vem do repositório, e não das linhas alteradas.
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
| `src/core` | Estatísticas, conquistas, nível, signo, cartões de perfil, versus e time em SVG, prévias e selo, composição da trilha (sem DOM) |
| `src/dados` | Cliente da API do GitHub (paginação, cota e limite secundário) |
| `src/ui` | Síntese do som, modo história, final animado em canvas, vídeo e PNG |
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
