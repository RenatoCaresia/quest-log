# Sprint 2 · Busca e backlog

- **Período:** 03/12/2026 a 09/12/2026 (1 semana)
- **Meta:** uma pessoa busca filmes, séries, jogos e livros num campo só e começa o seu backlog, já no primeiro acesso, no celular e no computador.

## Itens

| Issue | Item |
| --- | --- |
| #71 | S2-02 · Celular primeiro: wireframes e barra do app embaixo |
| #26 | QL-02 · Buscar títulos |
| #27 | QL-03 · Adicionar ao backlog |
| #68 | S2-01 · Primeiro acesso: pedir 3 itens antes do Início |

## Mudança antes do início

Em 02/12, antes de a sprint começar, o Renato decidiu que o Quest Log é pensado **primeiro para o celular**, com a barra do app embaixo, e o computador vira a adaptação. Entrou a S2-02 (#71) como primeiro item, para que a busca, o primeiro acesso e o backlog já nasçam no celular. Para caber na semana, a QL-11 (#69, Em alta na busca vazia) voltou para a Sprint 3, como estava previsto: ela era a primeira a sair se a semana apertasse.

Junto veio um princípio para o app todo: cada ação tem uma resposta na tela, e concluir algo tem que dar prazer, não só XP. Ver [Resposta a cada ação](../identidade-visual.md#resposta-a-cada-ação).

## Ordem de trabalho

1. Celular primeiro (S2-02): wireframes de celular no canvas, barra do app embaixo e o Playwright num celular emulado.
2. Critérios da QL-02 em Gherkin, escritos com o Renato, com o valor-limite de 1, 2 e 3 letras.
3. Adaptadores do TMDB, do IGDB e da Open Library, testados com MSW e respostas gravadas; depois, a tela da busca.
4. Critérios da QL-03 e a primeira migration: o gatilho que liga o RLS em toda tabela nova, as tabelas do backlog, as permissões e o teste de integração do RLS.
5. Adicionar ao backlog (QL-03).
6. Primeiro acesso com 3 itens (S2-01), juntando a busca e o adicionar.
7. Teste de ponta a ponta, no celular e no computador: buscar, adicionar e ver o item na lista.

## Ações da retrospectiva da Sprint 1

1. Sprints de 1 semana.
2. Não abrir o `.env.local` na tela: conferir as chaves com um comando que mostra só os nomes.
3. O bug da URL do Supabase na prévia vira teste: a configuração recusa uma URL que não seja da API.
4. Ideia nova vira issue com o label `ideia`, e o planejamento reserva um tempo para elas.
5. Rotina depois de cada merge: `git switch main`, `git pull` e, só para branches que existem no computador, `git branch -d <branch>`.

## Revisão e retrospectiva

A Sprint 2 não teve uma revisão própria: as Sprints 2 a 5 correram em fluxo contínuo. A retrospectiva das quatro está em [sprint-5.md](sprint-5.md#retrospectiva-das-sprints-2-a-5).
