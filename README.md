# commitei

O Wrapped do seu ano de código. Um comando lê o git de todos os seus projetos (inclusive os privados da empresa) e gera até 14 cartões do seu ano, um modo história em tela cheia e uma trilha musical feita a partir dos seus commits. **Tudo roda na sua máquina.**

```bash
npx commitei
```

Precisa de Node 18 ou mais novo e do git. Site: https://joaocarpim.github.io/commitei/

## O que ele mostra

**Cartões (1080×1350):** capa, total, hora favorita, calendário do ano, maior sequência, dia mais insano, **deploy na sexta** (commits na sexta depois das 16h, em forma de terminal), **commits em feriado** (feriados nacionais, Carnaval e Corpus Christi), palavras favoritas, **criou ou consertou** (pelas palavras das mensagens) com o maior commit do ano, linguagens, mensagem mais desesperada, perfil final e **versus**.

**Modo história:** os cartões em tela cheia, um por vez, com barras de progresso, setas, pausa e troca a cada dois compassos da trilha.

**Trilha do seu ano:** música gerada no navegador a partir dos seus números. Cada compasso é um mês; a quantidade de notas segue os commits do mês; a altura das notas vem dos horários em que você commita (a noite canta uma oitava acima); mês sem commit fica só com o acorde. O perfil escolhe o estilo (A Coruja vira "lo-fi de madrugada" em lá menor; O Maratonista, "sprint sem fim") e o ritmo de commits define o andamento. Dá para baixar em WAV.

**Versus sem servidor:** a página baixa uma figurinha (JSON só com números e nome). Seu amigo carrega a dele na página dele, ou você usa `--vs`, e sai um cartão de versus em cinco categorias.

## Uso

```bash
npx commitei                        # a pasta atual, o ano atual
npx commitei ~/projetos             # uma pasta com vários repositórios dentro
npx commitei --ano 2025
npx commitei --eu eu@empresa.com    # conta só commits desse e-mail (pode repetir)
npx commitei --sem-mensagens        # sem palavras nem cartão de mensagem
npx commitei --figurinha eu.json    # grava a sua figurinha para um amigo
npx commitei --vs amigo.json        # adiciona o cartão de versus
npx commitei --json                 # estatísticas em JSON, sem página
npx commitei --demo                 # exemplo com dados inventados
```

| Opção | O que faz |
|---|---|
| `--ano 2026` | Ano a contar. Padrão: o ano atual (em janeiro, o anterior). |
| `--eu e-mail` | Conta só commits desse e-mail. Padrão: os e-mails do seu `git config`, global e de cada repositório. |
| `--nome "Ana"` | Nome no cartão. Padrão: o do seu `git config`. |
| `--profundidade 5` | Quantas pastas descer procurando repositórios. |
| `--saida arq.html` | Onde gravar a página. Padrão: `commitei-ANO.html`. |
| `--sem-mensagens` | Não usa texto das mensagens de commit. |
| `--figurinha arq.json` | Grava a figurinha (só números e nome). |
| `--vs arq.json` | Adiciona o versus com a figurinha de outra pessoa. |
| `--sem-abrir` | Não abre o navegador. |

## Privacidade

- Só executa `git log` e `git config` nos seus repositórios. Não usa conta, token nem rede.
- A página gerada traz uma Content-Security-Policy que proíbe qualquer conexão (`default-src 'none'`). Dá para conferir na aba de rede do navegador.
- A fonte vai dentro da página; nada é buscado fora.
- Os cartões de palavras e de mensagem usam texto dos seus commits, que pode ter nome de cliente ou de projeto. Confira antes de postar, ou use `--sem-mensagens`. O nome dos projetos só aparece no terminal e, se você marcar, no cartão do total.

## Como a conta é feita

- Acha repositórios descendo a pasta (até `--profundidade`). Worktrees do mesmo projeto contam uma vez, e o mesmo commit não é somado duas vezes.
- Conta commits do seu e-mail em branches locais e remotos, **sem merges** e **sem o stash**.
- A hora e o dia vêm do relógio gravado em cada commit (data do autor). Quem commitou às 23h em Tóquio aparece como 23h.
- Linhas e linguagens ignoram arquivos gerados (lockfiles, `dist`, `build`, minificados, mapas, imagens). JSON, YAML, XML e Markdown não entram no ranking de linguagens.
- A "mensagem mais desesperada" é uma regra simples, sem IA: frases como "agora vai", gritaria, repetição no mesmo dia, mensagem de 1 ou 2 caracteres, madrugada. Se nenhuma pontuar, mostra a mais curta.
- "Deploy na sexta" conta commits na sexta a partir das 16h. Feriados seguem o calendário nacional (com Páscoa calculada) mais Carnaval e Corpus Christi; Consciência Negra entra a partir de 2024.
- "Criou ou consertou" classifica cada mensagem por palavras (fix, corrige, erro → consertou; feat, adiciona, cria, novo → criou; ajuste, refactor, atualiza, remove → ajustou).
- Os perfis também são regras (por exemplo, "A Coruja" exige 18% ou mais dos commits entre 0h e 5h59).

### Limites

- Commits com outro e-mail não entram. Use `--eu`.
- Commit reescrito (rebase, amend) vale pela data que ficou gravada nele.
- Squash merge no GitHub atribui o commit final a quem fez o merge, e não aos autores dos commits originais.
- Repositórios clonados só com parte do histórico (clone raso) contam só o que existe na máquina.

## Desenvolvimento

```bash
npm test          # testes (precisam de git; um deles usa xmllint)
npm run demo      # gera commitei-demo.html com dados inventados
npm run site      # regenera site/index.html
```

Sem dependências de execução. O código fica em `src/`: `git.js` (varredura e leitura), `stats.js` e `feriados.js` (contas), `render.js` (cartões em SVG), `musica.js` (composição da trilha), `pagina.js` e `cliente.js` (página, modo história e síntese do som).

## Licença

MIT. Fonte Bricolage Grotesque, SIL Open Font License (veja `src/fontes/OFL.txt`).
