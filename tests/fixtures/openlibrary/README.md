# Respostas reais da Open Library

Estes arquivos são respostas de verdade do endpoint `search.json` da Open Library, capturadas pelo spike S0-08 (`scripts/spike-open-library.mjs`).

Os testes do adaptador da Open Library (QL-02) usam estas respostas como mocks: o teste nunca chama a API real, mas recebe dados com o formato real, campos faltando incluídos.

| Arquivo | O que é |
| --- | --- |
| `busca-completa.json` | Dom Casmurro: livro encontrado com capa (`cover_i`) e número de páginas (`number_of_pages_median`) |
| `busca-incompleta.json` | Grande Sertão em quadrinhos: um falso positivo, sem capa e sem número de páginas |
| `busca-vazia.json` | Busca sem nenhum resultado (`docs` vazio) |
| `livros-duna.json` | Busca por "duna" com até 20 resultados, a nota do público (`ratings_average`) e a edição que combina com a busca (`editions`), gravada por `npm run respostas:gravar` para a QL-02 |
| `livros-grande-sertao.json` | Busca por "Grande Sertão Veredas", sem os dois-pontos, gravada pelo mesmo script |
| `paginas-dune.json` | O número de páginas de Dune (`key:/works/OL893414W`), para o progresso da QL-10, gravado em 07/12/2026 com `npm run respostas:gravar -- progresso` |
| `paginas-sem-numero.json` | O Grande Sertão em quadrinhos, que não tem o número de páginas, gravado pelo mesmo comando |
| `nota-dune.json` | A nota do público de Dune (`ratings_average` e `ratings_count`), para a ficha, gravada em 08/12/2026 com `npm run respostas:gravar -- nota` |
| `nota-sem-avaliacoes.json` | O Grande Sertão em quadrinhos, sem avaliações, gravado pelo mesmo comando |
| `em-alta-semana.json` | Os 20 livros em alta da semana (`trending/weekly.json`), para o "Em alta" da QL-11, gravados em 09/12/2026 com `npm run respostas:gravar -- em-alta` |
| `livros-tres-corpos.json` | Busca por "o problema dos três corpos", com a edição em português e a língua dela: a obra se chama "三体". Gravada em 16/12/2026, com o mesmo pedido de `npm run respostas:gravar -- titulo-em-portugues` |
| `livros-patrick-rothfuss.json` | Busca por "patrick rothfuss", com edições em português, em espanhol, em francês e sem a língua, gravada no mesmo dia |

Capturadas em 01/12/2026. O resultado completo do spike está em [`docs/spikes/s0-08-open-library.md`](../../docs/spikes/s0-08-open-library.md).

Não edite estes arquivos à mão. Se a Open Library mudar o formato das respostas, rode o script de novo para capturar respostas novas.
