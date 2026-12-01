# Respostas reais da Open Library

Estes arquivos são respostas de verdade do endpoint `search.json` da Open Library, capturadas pelo spike S0-08 (`scripts/spike-open-library.mjs`).

Os testes do adaptador da Open Library (QL-02) usam estas respostas como mocks: o teste nunca chama a API real, mas recebe dados com o formato real, campos faltando incluídos.

| Arquivo | O que é |
| --- | --- |
| `busca-completa.json` | Livro encontrado com capa (`cover_i`) e número de páginas (`number_of_pages_median`) |
| `busca-incompleta.json` | Livro encontrado, mas sem capa ou sem número de páginas |
| `busca-vazia.json` | Busca sem nenhum resultado (`docs` vazio) |

Não edite estes arquivos à mão. Se a Open Library mudar o formato das respostas, rode o script de novo para capturar respostas novas.
