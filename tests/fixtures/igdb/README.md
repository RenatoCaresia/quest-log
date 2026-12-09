# Respostas reais do IGDB

Respostas de verdade da busca do IGDB (jogos), gravadas pelo script `scripts/gravar-respostas.mjs` (`npm run respostas:gravar`). Os testes do adaptador do IGDB (QL-02) usam estas respostas como mocks: o teste nunca chama a API real.

| Arquivo | O que é |
| --- | --- |
| `jogos-hollow-knight.json` | Busca por "hollow knight", com capa, nota e estúdio |
| `jogos-duna.json` | Busca por "duna", em português: mostra se o IGDB acha jogos pelo nome em português |
| `jogos-dune.json` | Busca por "dune", em inglês |
| `jogos-vazia.json` | Busca sem nenhum resultado |
| `tipos-de-jogo.json` | Os tipos de registro do IGDB (jogo, DLC, remake...), com o número de cada um |
| `nota-hades.json` | A nota do público de Hades (`total_rating` e `total_rating_count`, `where id = 113112`), para a ficha, gravada em 08/12/2026 com `npm run respostas:gravar -- nota` |
| `tipos-de-popularidade.json` | Os tipos de popularidade da IGDB (visitas, quer jogar, jogando...), com o número de cada um |
| `em-alta-quer-jogar-popularidade.json` | Os 20 jogos com mais "quer jogar" (`popularity_primitives`, tipo 2), só com o id de cada jogo: é o "Em alta" da QL-11 (decidido em 09/12/2026) |
| `em-alta-quer-jogar-jogos.json` | O nome, a capa, a nota, o estúdio, o tipo e os temas desses 20 jogos (`where id = (...)`) |
| `em-alta-visitas-popularidade.json` | Os 20 jogos mais visitados (tipo 1), que trazem jogos eróticos |
| `em-alta-visitas-jogos.json` | Os detalhes desses 20, com os temas: o tema 42 é o erótico, que a conversão tira |

As tendências foram gravadas em 09/12/2026 com `npm run respostas:gravar -- em-alta`, também sem os filtros de tipo e de tema.

As buscas são gravadas sem o filtro de tipos que o app usa (`game_type` e `version_parent`), para os testes conferirem que a conversão tira as DLCs, as edições e os mods.

Não edite estes arquivos à mão. Se o IGDB mudar o formato das respostas, rode o script de novo.
