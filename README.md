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
```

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

## Limites, sem letra miúda

- Entram só **commits públicos** que o GitHub associa ao seu perfil, na branch principal de cada repositório. Merges não contam.
- Sem login, o GitHub permite **10 buscas por minuto** e 1.000 resultados por busca. Perfis com muitos commits levam mais tempo, e o site espera a liberação sozinho, com contagem regressiva.
- A linguagem vem do repositório, e não das linhas alteradas.
- O vídeo é gravado em tempo real: deixe a aba aberta até terminar (de 30 a 45 segundos).
- O horário é o relógio gravado em cada commit: quem commitou às 23h em Tóquio aparece como 23h.
- Os feriados seguem o calendário nacional, mais Carnaval e Corpus Christi. Consciência Negra entra a partir de 2024.
- A "mensagem mais desesperada", o "criou ou consertou" e os perfis são regras simples, sem IA.
- **Confira antes de postar:** os cartões de palavras e de mensagem usam texto real dos seus commits. Dá para trocar a mensagem ou esconder o cartão.

## Desenvolvimento

TypeScript estrito, Vite e Vitest, sem dependências de execução.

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
| `src/core` | Estatísticas, feriados, cartões de perfil e de versus em SVG, composição da trilha (sem DOM) |
| `src/dados` | Cliente da API do GitHub (paginação, cota e limite secundário) |
| `src/ui` | Síntese do som, modo história, final animado em canvas, vídeo e PNG |
| `src/main.ts` | A página |

Fluxo de branches: o trabalho entra em `develop`, e a `main` recebe o que vai para o ar. Cada push na `main` publica o site na branch `gh-pages`.

Ideias e correções são bem-vindas em [issues](https://github.com/joaocarpim/commitei/issues).

## Licença

MIT. Fonte [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), SIL Open Font License (veja `src/fontes/OFL.txt`). Não é afiliado ao GitHub.

<div align="center">

Feito por [João Carpim](https://github.com/joaocarpim). Se o commitei te fez rir do seu próprio ano, deixa uma ⭐.

</div>
