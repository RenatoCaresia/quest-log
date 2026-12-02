# Sprint 2 · Busca e backlog

- **Período:** 03/12/2026 a 09/12/2026 (1 semana)
- **Meta:** uma pessoa busca filmes, séries, jogos e livros num campo só e começa o seu backlog, já no primeiro acesso.

## Itens

| Issue | Item |
| --- | --- |
| #26 | QL-02 · Buscar títulos |
| #27 | QL-03 · Adicionar ao backlog |
| #68 | S2-01 · Primeiro acesso: pedir 3 itens antes do Início |
| #69 | QL-11 · Ver o que está em alta na busca |

A QL-11 veio da ideia #61, escolhida pelo Renato no planejamento. Se a semana apertar, ela é a primeira a sair, porque a meta não depende dela.

## Ordem de trabalho

1. Critérios da QL-02 em Gherkin, escritos com o Renato, com o valor-limite de 1, 2 e 3 letras.
2. Adaptadores do TMDB, do IGDB e da Open Library, testados com MSW e respostas gravadas; depois, a tela da busca.
3. Critérios da QL-03 e a primeira migration: o gatilho que liga o RLS em toda tabela nova, as tabelas do backlog, as permissões e o teste de integração do RLS.
4. Adicionar ao backlog (QL-03).
5. Primeiro acesso com 3 itens (S2-01), juntando a busca e o adicionar.
6. Em alta na busca vazia (QL-11).
7. Teste de ponta a ponta: buscar, adicionar e ver o item na lista.

## Ações da retrospectiva da Sprint 1

1. Sprints de 1 semana.
2. Não abrir o `.env.local` na tela: conferir as chaves com um comando que mostra só os nomes.
3. O bug da URL do Supabase na prévia vira teste: a configuração recusa uma URL que não seja da API.
4. Ideia nova vira issue com o label `ideia`, e o planejamento reserva um tempo para elas.
5. Rotina depois de cada merge: `git switch main`, `git pull` e, só para branches que existem no computador, `git branch -d <branch>`.
