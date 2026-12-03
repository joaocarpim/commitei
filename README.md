<div align="center">

# commitei

**O Wrapped do seu ano de código, em português.**

Digite o seu @ do GitHub e veja o seu ano em cartões, numa história em tela cheia e com uma trilha musical composta com os seus próprios commits. Desafie um amigo e descubra quem levou o ano.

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
3. Assista à história com trilha, baixe os cartões em PNG e poste.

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
| Linguagens | Pela linguagem de cada repositório (ou por linhas, na importação) |
| Mensagem mais desesperada | Aquele "agora vai!!!" das duas da manhã |
| Perfil | A Coruja, O Madrugador, O Plantonista, O Maratonista… |
| **Versus** | Você contra um amigo em seis categorias |

<img src="docs/resultado.png" alt="Resultado de um perfil: nome, números do ano, botão Assistir com trilha, faixa da trilha e campo para desafiar alguém">

## Música do começo ao fim

O site tem trilha sonora: ela começa no primeiro clique ou tecla (os navegadores não deixam um site tocar som antes disso) e segue tocando enquanto você navega, com um botão flutuante para desligar. A página inteira se mexe no ritmo: a grade de contribuições, o baralho de cartões e a partitura pulsam a cada bumbo, e a rolagem desloca o fundo, inclina os cartões da esteira e revela as seções.

## Modo história, com trilha própria

<img src="docs/modo-historia.png" alt="Modo história: cartão de deploy na sexta em tela cheia, com barras de progresso e controles">

Os cartões passam em tela cheia, como stories, trocando a cada dois compassos da música. A trilha é composta no seu navegador a partir dos seus números:

- **Cada compasso é um mês.** Mês cheio vira oito notas; mês parado fica só no acorde.
- **O horário vira melodia.** Commit à noite canta uma oitava acima.
- **O perfil vira estilo.** Progressões de pop nostálgico entre 100 e 132 bpm, com bumbo em todos os tempos, palmas, baixo pulsando e arpejo com eco de synth. A Coruja toca *synthwave de madrugada* em lá menor; O Maratonista, *sprint sem fim* em mi maior.
- **Mesmos dados, mesma música.** Dá para baixar em WAV e usar no vídeo do post.

## Versus

Digite dois perfis na seção **Quem levou o ano?**, ou use **Desafiar alguém** no seu resultado. O commitei compara commits, dias ativos, maior sequência, madrugada, deploy na sexta e estrelas, e gera um cartão para postar.

## Repositórios privados

O GitHub só mostra o que é público. Para contar os projetos da empresa sem expor nada, o site mostra um comando para você rodar na pasta dos seus projetos:

```bash
# macOS e Linux (o site gera o comando com o ano certo)
for d in $(find . -maxdepth 4 -name .git -prune -exec dirname {} \;); do git -C "$d" log --branches --remotes --no-merges --numstat --author="$(git config user.email)" --since=2026-01-01 --until=2027-01-01 --format="@@%H%x1f%aI%x1f%s%x1f$(basename "$(dirname "$(git -C "$d" rev-parse --path-format=absolute --git-common-dir)")")"; done > commitei.txt
```

Depois é só soltar o `commitei.txt` no site. O arquivo é lido pelo navegador e não vai para lugar nenhum. Ele traz só datas, mensagens, nomes de repositório e contagem de linhas, sem código. O site também tem a versão para Windows (PowerShell).

## Limites, sem letra miúda

- Pelo @ entram só **commits públicos** que o GitHub associa ao seu perfil, na branch principal de cada repositório. Merges não contam.
- Sem login, o GitHub permite **10 buscas por minuto** e 1.000 resultados por busca. Perfis com muitos commits levam mais tempo, e o site espera a liberação sozinho, com contagem regressiva.
- Pelo @, a linguagem vem do repositório, e não das linhas alteradas. Na importação, vem das linhas.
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
| `src/core` | Estatísticas, feriados, cartões em SVG e composição da trilha (sem DOM) |
| `src/dados` | Cliente da API do GitHub e leitor do log importado |
| `src/ui` | Síntese do som, modo história e exportação em PNG |
| `src/main.ts` | A página |

Fluxo de branches: o trabalho entra em `develop`, e a `main` recebe o que vai para o ar. Cada push na `main` publica o site na branch `gh-pages`.

Ideias e correções são bem-vindas em [issues](https://github.com/joaocarpim/commitei/issues).

## Licença

MIT. Fonte [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), SIL Open Font License (veja `src/fontes/OFL.txt`). Não é afiliado ao GitHub.

<div align="center">

Feito por [João Carpim](https://github.com/joaocarpim). Se o commitei te fez rir do seu próprio ano, deixa uma ⭐.

</div>
