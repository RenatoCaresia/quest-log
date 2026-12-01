# Spike S0-08: a Open Library atende livros brasileiros?

- **Data:** 01/12/2026
- **Issue:** #21
- **Decisão:** a Open Library é a fonte de livros do Quest Log. O ADR-002 (Google Books como segunda fonte) não será aberto agora.

## A pergunta e o critério

Spike é uma investigação curta que termina numa decisão. A pergunta: a Open Library tem os livros brasileiros que as pessoas vão cadastrar?

O critério foi definido no issue **antes** de olhar os dados, para a conclusão não ser ajustada depois: se menos de 7 dos 10 livros aparecerem com capa, abrimos o ADR-002 para a Google Books como segunda fonte.

## Como foi feito

O script [`scripts/spike-open-library.mjs`](../../scripts/spike-open-library.mjs) buscou 10 livros no endpoint `search.json`, com os parâmetros `title` e `author`, pedindo só os campos usados (`fields=key,title,author_name,first_publish_year,cover_i,number_of_pages_median,language`) e só o primeiro resultado (`limit=1`). Os pedidos saíram identificados no `User-Agent`, com nome do app e e-mail, a 2 por segundo, abaixo do limite de 3 por segundo para apps identificados.

Os livros foram escolhidos para variar a dificuldade: clássicos, sucessos recentes, um best-seller internacional, fantasia nacional e um autor pouco conhecido.

## Resultado

| # | Livro | Tipo | Apareceu | Capa | Páginas | Edição em português | Encontrado como | Veredito |
|---|---|---|---|---|---|---|---|---|
| 1 | Dom Casmurro (Machado de Assis) | clássico | sim | sim | 269 | sim | Dom Casmurro / Machado de Assis (1899) | certo |
| 2 | Grande Sertão: Veredas (Guimarães Rosa) | clássico | sim | não | não | não | Grande sertao veredas - Edicao em quadrinhos / João Guimarães Rosa (2019) | **livro errado** |
| 3 | A Hora da Estrela (Clarice Lispector) | clássico | sim | sim | 96 | sim | A Hora da Estrela / Clarice Lispector (1977) | certo |
| 4 | Capitães da Areia (Jorge Amado) | clássico | sim | sim | 283 | sim | Capitães da Areia / Jorge Leal Amado de Faria (1937) | certo, autor com o nome completo |
| 5 | O Alquimista (Paulo Coelho) | best-seller internacional | sim | sim | 197 | sim | O Alquimista / Paulo Coelho (1988) | certo |
| 6 | Torto Arado (Itamar Vieira Junior) | premiado recente | sim | sim | 280 | sim | Torto Arado / Itamar Vieira Junior, Itamar Vieira Júnior (2019) | certo, autor duplicado |
| 7 | Tudo É Rio (Carla Madeira) | best-seller recente | sim | sim | 213 | sim | Tudo é rio / Carla Madeira (1988) | certo, **ano errado** (o livro é de 2014) |
| 8 | O Avesso da Pele (Jeferson Tenório) | premiado recente | sim | sim | não | sim | O avesso da pele / Jeferson Tenório (2020) | certo, sem páginas |
| 9 | A Batalha do Apocalipse (Eduardo Spohr) | fantasia nacional | sim | sim | 586 | sim | A Batalha do Apocalipse / Eduardo Spohr (2011) | certo |
| 10 | Os Supridores (José Falero) | pouco conhecido | sim | sim | 302 | sim | Os Supridores / José Falero (2019) | certo |

| Medida | Resultado |
| --- | --- |
| Apareceu algum resultado | 10/10 |
| Apareceu o livro certo | 9/10 |
| Com capa (todos o livro certo) | **9/10** (meta: 7) |
| Com número de páginas | 8/10 |

O resumo do script dizia "apareceram 10/10", mas a conferência livro a livro mostrou que um deles era um **falso positivo**: a busca devolveu um resultado, mas não o livro procurado. O critério continua cumprido, porque os 9 livros com capa são todos o livro certo.

## Aprendizados para a QL-02 (busca unificada)

1. **Nunca escolher o primeiro resultado automaticamente.** O primeiro resultado pode ser uma adaptação ou outra edição (Grande Sertão em quadrinhos). A busca mostra uma lista e a pessoa escolhe. O IGDB mostrou o mesmo problema no S0-07 (Hollow Knight veio com o ano de outra versão).
2. **Caracteres especiais no título.** No caso do Grande Sertão, a busca achou um único resultado (`numFound: 1`). Hipótese: os dois-pontos de "Grande Sertão: Veredas" atrapalham a busca, porque a sintaxe de consulta da Open Library usa `campo:valor`. A confirmar na QL-02, com um teste que limpa a pontuação do termo buscado.
3. **O autor vem bagunçado.** Pode vir com o nome completo ("Jorge Leal Amado de Faria") ou repetido com e sem acento ("Junior" e "Júnior"). Vamos mostrar o primeiro autor e remover repetições ignorando acentos.
4. **O ano não é confiável.** "Tudo é rio" veio com 1988. O ano serve só para exibir, nunca para uma regra do jogo.
5. **O número de páginas pode faltar.** A pessoa precisa conseguir informar as páginas à mão, e as metas de leitura precisam funcionar sem esse dado.

Cada aprendizado vira um caso de teste da QL-02, com as respostas reais salvas como fixtures.

## Respostas salvas para os testes

Em [`tests/fixtures/openlibrary/`](../../tests/fixtures/openlibrary/):

| Arquivo | Conteúdo |
| --- | --- |
| `busca-completa.json` | Dom Casmurro, com capa e 269 páginas |
| `busca-incompleta.json` | Grande Sertão em quadrinhos, sem capa e sem páginas (o falso positivo) |
| `busca-vazia.json` | Busca por um livro que não existe, com `docs` vazio |

## Limites deste spike

- A amostra tem 10 livros escolhidos por nós, então ela indica o caminho, mas não prova que todo livro brasileiro está lá.
- Olhamos só o primeiro resultado de cada busca.
- **Revisitar a decisão** se, depois do lançamento, os usuários relatarem com frequência livros que não aparecem. Aí o ADR-002 volta à mesa.
