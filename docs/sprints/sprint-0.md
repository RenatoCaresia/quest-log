# Sprint 0 · Fundação

- **Período:** 26/11/2026 a 01/12/2026
- **Meta:** deixar a base pronta para começar as funcionalidades.
- **Resultado:** 11 de 11 tarefas prontas (issues #14 a #24).

## O que foi entregue

- Repositório, fluxo de trabalho (GitHub Flow, merge commit, prefixos de commit) e quadro no GitHub Projects.
- CI no GitHub Actions bloqueando merge com teste falhando, e Dependabot agrupando atualizações.
- Primeira regra de negócio com TDD: o cálculo de nível, que sobreviveu à mudança dos valores ×10.
- Supabase em três ambientes: local (Docker), staging e produção.
- Deploy na Vercel com prévia por pull request: https://quest-log-coral.vercel.app
- Chaves do TMDB, do IGDB e da Open Library, com um teste de fumaça (`npm run apis:testar`).
- Spike da Open Library: ela atende os livros brasileiros (9 de 10 com capa).
- Identidade visual no código: tokens de cor, fonte e logo em SVG.
- Wireframes das 8 telas e as regras pendentes do jogo decididas.

## Retrospectiva

### O que funcionou

- O CI pegou desde o primeiro dia um erro que só aparecia num ambiente limpo.
- O TDD deixou mudar os valores de XP com segurança.
- O spike achou falsos positivos antes de existir uma linha da busca.
- A prévia por PR deixou ver cada mudança no ar antes de aprovar.

### O que travou

- **Na visão do Renato:** as integrações com outras plataformas, como a Vercel e o Supabase, foram a parte mais difícil em relação ao resto.
- Comandos do Git na ordem errada (`pull` e `branch -d` antes do merge).
- Ambientes da Vercel: Production e Preview, e variáveis com nomes trocados.
- Um token do TMDB apareceu inteiro num print (foi regenerado).
- O VS Code salvou por cima uma versão antiga do `package.json`.

### O que o Renato mais gostou

Aprender todas as plataformas e tecnologias, mesmo quando emperra um pouco, incluindo módulos novos para ele, como o GitHub Projects.

### Ações para a Sprint 1

1. Rotina fixa depois de cada merge: `git switch main`, `git pull`, `git branch -d <branch>`.
2. Antes de mandar um print, conferir se há chave ou senha na tela.
3. Nas integrações novas (Supabase Auth, e-mail), ir um passo de cada vez, com um print de conferência a cada tela.
