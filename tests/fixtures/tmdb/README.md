# Respostas reais do TMDB

Respostas de verdade da busca do TMDB (filmes e séries), gravadas pelo script `scripts/gravar-respostas.mjs` (`npm run respostas:gravar`). Os testes do adaptador do TMDB (QL-02) usam estas respostas como mocks: o teste nunca chama a API real.

| Arquivo | O que é |
| --- | --- |
| `filmes-duna.json` | Busca de filmes por "duna", em português |
| `series-duna.json` | Busca de séries por "duna", em português |
| `filmes-vazia.json` | Busca sem nenhum resultado |
| `creditos-do-primeiro-filme.json` | Créditos do primeiro filme, para decidir se vale um pedido a mais para mostrar o diretor |

Não edite estes arquivos à mão. Se o TMDB mudar o formato das respostas, rode o script de novo.
