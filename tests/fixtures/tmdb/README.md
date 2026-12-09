# Respostas reais do TMDB

Respostas de verdade da busca do TMDB (filmes e séries), gravadas pelo script `scripts/gravar-respostas.mjs` (`npm run respostas:gravar`). Os testes do adaptador do TMDB (QL-02) usam estas respostas como mocks: o teste nunca chama a API real.

| Arquivo | O que é |
| --- | --- |
| `filmes-duna.json` | Busca de filmes por "duna", em português |
| `series-duna.json` | Busca de séries por "duna", em português |
| `filmes-vazia.json` | Busca sem nenhum resultado |
| `creditos-do-primeiro-filme.json` | Créditos do primeiro filme, para decidir se vale um pedido a mais para mostrar o diretor |
| `serie-duna-a-profecia.json` | Os detalhes da série Duna: A Profecia (`/tv/90228`), com os episódios de cada temporada e os especiais (a temporada 0), para o progresso da QL-10 |
| `serie-breaking-bad.json` | Os detalhes de Breaking Bad (`/tv/1396`): cinco temporadas e os especiais, para o progresso da QL-10 |
| `filme-matrix.json` | Os detalhes de Matrix (`/movie/603`), com a nota do público (`vote_average` e `vote_count`), para a ficha, gravados em 08/12/2026 com `npm run respostas:gravar -- nota`. A nota da série vem de `serie-duna-a-profecia.json` |
| `em-alta-filmes.json` | Os filmes em alta da semana (`/trending/movie/week`), em português, para o "Em alta" da QL-11 |
| `em-alta-series.json` | As séries em alta da semana (`/trending/tv/week`), em português |

As duas séries foram gravadas em 07/12/2026 com `npm run respostas:gravar -- progresso`, que grava só as respostas do progresso.

As tendências foram gravadas em 09/12/2026 com `npm run respostas:gravar -- em-alta`.

Não edite estes arquivos à mão. Se o TMDB mudar o formato das respostas, rode o script de novo.
