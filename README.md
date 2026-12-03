<div align="center">

# commitei

**O Wrapped do seu ano de código, feito na sua máquina.**

Um comando lê o git de todos os seus projetos, até os privados da empresa, e transforma o seu ano em cartões para postar, uma história em tela cheia e uma trilha musical composta com os seus próprios commits.

```bash
npx commitei
```

[**Ver o site**](https://joaocarpim.github.io/commitei/) ·
[Como funciona](#como-a-conta-é-feita) ·
[Privacidade](#privacidade) ·
[Opções](#opções)

[![ci](https://github.com/joaocarpim/commitei/actions/workflows/ci.yml/badge.svg)](https://github.com/joaocarpim/commitei/actions/workflows/ci.yml)
![node](https://img.shields.io/badge/node-%3E%3D18-2336F0)
![dependências](https://img.shields.io/badge/depend%C3%AAncias-0-FFC529)
![licença](https://img.shields.io/badge/licen%C3%A7a-MIT-15152B)

<img src="docs/historia.gif" width="320" alt="Os cartões do commitei passando um por um, como uma história">

</div>

---

## Por que mais um Wrapped?

Os Wrapped de GitHub só enxergam o que está público na sua conta. O seu ano de verdade está nos repositórios da empresa, nos projetos de cliente e no GitLab interno, e nada disso pode sair da sua máquina.

O commitei roda `git log` direto nos repositórios que você já tem clonados. **Não pede conta nem token, e não faz nenhuma requisição de rede.**

|                       | Wrapped por usuário do GitHub   | **commitei**                            |
| --------------------- | ------------------------------- | --------------------------------------- |
| De onde vêm os dados  | Da sua conta pública            | Do git na sua máquina                   |
| Projetos da empresa   | Ficam de fora                   | Entram, se estiverem na pasta           |
| Vários repositórios   | Um usuário por vez              | Uma pasta inteira, worktrees incluídas  |
| Comparar com amigo    | Pelo site, com dados públicos   | Troca de figurinha, só números          |
| Formato               | Uma página ou um cartão         | História, trilha musical e até 14 cartões |
| Idioma                | Em geral inglês                 | Português                               |

## O que você ganha

<img src="docs/cartoes.png" alt="Oito cartões de exemplo do commitei: capa, total, horário, deploy na sexta, feriados, criou ou consertou, mensagem e perfil">

<sub>Cartões de exemplo, com dados inventados (`npx commitei --demo`).</sub>

**Até 14 cartões em 1080×1350**, o formato de post do LinkedIn e do Instagram:

- **Capa e total:** commits, dias ativos e quanto do ano você commitou.
- **Hora favorita:** o seu horário campeão e quantos commits saíram depois da meia-noite.
- **Calendário:** o ano dia a dia e o seu dia da semana.
- **Maior sequência** de dias seguidos e a maior pausa.
- **Dia mais insano:** o dia com mais commits, do primeiro ao último horário.
- **Deploy na sexta:** commits na sexta depois das 16h, com o push mais tarde do ano num terminal.
- **Commitou no feriado:** Tiradentes, Carnaval, Finados…
- **Palavras favoritas:** quantas vezes você escreveu "fix" e "ajuste".
- **Criou ou consertou:** se o seu ano foi de construir ou de apagar incêndio, e o seu maior commit.
- **Linguagens** por linhas alteradas, sem contar arquivos gerados.
- **A mensagem mais desesperada** do ano ("agora vai!!!").
- **Seu perfil:** A Coruja, O Madrugador, O Plantonista, O Maratonista…
- **Versus** com um amigo.

## Modo história, com trilha própria

<img src="docs/modo-historia.png" alt="Modo história: um cartão em tela cheia, com barras de progresso no topo e controles embaixo">

Clique em **Assistir com trilha** e os cartões passam em tela cheia, um por vez, como stories.

A música é composta a partir dos seus números e tocada pelo próprio navegador:

- **Cada compasso é um mês.** Mês cheio vira oito notas; mês parado fica só no acorde. As suas férias viram silêncio no meio da música.
- **O horário vira melodia.** A altura das notas vem das horas em que você commita, e commit à noite canta uma oitava acima.
- **O perfil vira estilo.** A Coruja toca *lo-fi de madrugada* em lá menor; O Maratonista, *sprint sem fim* em mi mixolídio. O seu ritmo de commits define o andamento.
- **Mesmos dados, mesma música.** Dá para baixar em WAV e usar no vídeo do post.

## Versus, sem servidor

<img src="docs/versus.png" alt="Cartão de versus entre Ana e Daniel, com placar de 4 a 1 em cinco categorias">

Baixe a sua **figurinha**, um JSON com só números e nome (sem mensagens e sem nomes de projeto), e mande para um amigo. Ele carrega a dele na página dele, e sai um cartão de quem levou o ano em cinco categorias: commits, dias ativos, maior sequência, madrugada e deploy na sexta.

```bash
npx commitei --figurinha eu.json     # gera a sua
npx commitei --vs amigo.json         # cria o cartão de versus
```

## Começar

Precisa de **Node 18 ou mais novo** e do **git**. Rode na pasta onde ficam os seus projetos:

```bash
cd ~/projetos
npx commitei
```

O commitei acha os repositórios, mostra um resumo no terminal e abre a página com os cartões.

<img src="docs/pagina.png" alt="Página gerada pelo commitei: título Seu 2026 em commits, botão Assistir com trilha e gráfico de commits por mês">

## Opções

```bash
npx commitei                        # a pasta atual, o ano atual
npx commitei ~/projetos             # uma pasta com vários repositórios dentro
npx commitei --ano 2025             # outro ano
npx commitei --eu eu@empresa.com    # conta só commits desse e-mail (pode repetir)
npx commitei --sem-mensagens        # sem palavras nem cartão de mensagem
npx commitei --figurinha eu.json    # grava a sua figurinha para um amigo
npx commitei --vs amigo.json        # adiciona o cartão de versus
npx commitei --json                 # estatísticas em JSON, sem página
npx commitei --demo                 # exemplo com dados inventados
```

| Opção                  | O que faz                                                                     |
| ---------------------- | ----------------------------------------------------------------------------- |
| `--ano 2026`           | Ano a contar. Padrão: o ano atual (em janeiro, o anterior).                   |
| `--eu e-mail`          | Conta só commits desse e-mail. Padrão: os e-mails do seu `git config`.        |
| `--nome "Ana"`         | Nome no cartão. Padrão: o do seu `git config`.                                |
| `--profundidade 5`     | Quantas pastas descer procurando repositórios.                                |
| `--saida arq.html`     | Onde gravar a página. Padrão: `commitei-ANO.html`.                            |
| `--sem-mensagens`      | Não usa texto das mensagens de commit.                                        |
| `--figurinha arq.json` | Grava a figurinha (só números e nome).                                        |
| `--vs arq.json`        | Adiciona o versus com a figurinha de outra pessoa.                            |
| `--sem-abrir`          | Não abre o navegador.                                                         |
| `--json`               | Imprime as estatísticas em JSON.                                              |
| `--demo`               | Mostra um exemplo com dados inventados.                                       |

Na página, dá para trocar o nome, escolher outra mensagem ou esconder esse cartão, e baixar ou copiar cada cartão em PNG.

## Privacidade

- Só executa `git log` e `git config`. **Sem conta, sem token, sem rede.**
- A página gerada traz uma Content-Security-Policy que proíbe qualquer conexão (`default-src 'none'`). Abra as ferramentas do navegador e confira: a aba de rede fica vazia.
- A fonte vai dentro da página, e a música é sintetizada no navegador.
- **Confira antes de postar:** os cartões de palavras e de mensagem usam texto real dos seus commits, que pode ter nome de cliente ou de projeto. Troque a mensagem, esconda o cartão ou use `--sem-mensagens`.
- O nome dos projetos só aparece no terminal e, se você marcar, no cartão do total.

## Como a conta é feita

- **Repositórios:** desce a pasta até `--profundidade`. Worktrees do mesmo projeto contam uma vez, e o mesmo commit não é somado duas vezes.
- **Commits:** só os dos seus e-mails, em branches locais e remotos, **sem merges** e **sem o stash**.
- **Horário:** vem do relógio gravado em cada commit (data do autor). Quem commitou às 23h em Tóquio aparece como 23h.
- **Linhas e linguagens:** ignoram lockfiles, `dist`, `build`, minificados, mapas e imagens. JSON, YAML, XML e Markdown não entram no ranking.
- **Deploy na sexta:** commits na sexta a partir das 16h.
- **Feriados:** calendário nacional com a Páscoa calculada para cada ano, mais Carnaval e Corpus Christi. Consciência Negra entra a partir de 2024.
- **Criou ou consertou:** classifica cada mensagem por palavras (fix, corrige, erro → consertou; feat, adiciona, cria, novo → criou; ajuste, refactor, atualiza, remove → ajustou).
- **Mensagem mais desesperada:** regra simples, sem IA ("agora vai", gritaria, repetição no mesmo dia, mensagem de um caractere, madrugada). Se nenhuma pontuar, mostra a mais curta.
- **Perfis:** também são regras. Por exemplo, A Coruja exige 18% ou mais dos commits entre 0h e 5h59.

### Limites

- Commits feitos com outro e-mail não entram. Use `--eu`.
- Commit reescrito (rebase, amend) vale pela data que ficou gravada nele.
- Squash merge no GitHub atribui o commit a quem fez o merge.
- Clone raso conta só o histórico que existe na máquina.

## Desenvolvimento

```bash
git clone https://github.com/joaocarpim/commitei
cd commitei
npm test          # testes (precisam de git e xmllint)
npm run demo      # gera commitei-demo.html com dados inventados
npm run site      # regenera site/index.html
```

Sem dependências de execução. O código fica em `src/`:

| Arquivo                      | Papel                                            |
| ---------------------------- | ------------------------------------------------ |
| `git.js`                     | Acha os repositórios e lê o `git log`            |
| `stats.js`, `feriados.js`    | Faz as contas                                    |
| `render.js`                  | Desenha os cartões em SVG                        |
| `musica.js`                  | Compõe a trilha a partir das estatísticas        |
| `pagina.js`, `cliente.js`    | Página, modo história e síntese do som           |

Ideias e correções são bem-vindas em [issues](https://github.com/joaocarpim/commitei/issues) e pull requests.

## Licença

MIT. Fonte [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), SIL Open Font License (veja `src/fontes/OFL.txt`).

<div align="center">

Feito por [João Carpim](https://github.com/joaocarpim). Se o commitei te fez rir do seu próprio ano, deixa uma ⭐.

</div>
