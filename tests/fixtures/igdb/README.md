# Respostas reais do IGDB

Respostas de verdade da busca do IGDB (jogos), gravadas pelo script `scripts/gravar-respostas.mjs` (`npm run respostas:gravar`). Os testes do adaptador do IGDB (QL-02) usam estas respostas como mocks: o teste nunca chama a API real.

| Arquivo | O que é |
| --- | --- |
| `jogos-hollow-knight.json` | Busca por "hollow knight", com capa, nota e estúdio |
| `jogos-duna.json` | Busca por "duna", em português: mostra se o IGDB acha jogos pelo nome em português |
| `jogos-dune.json` | Busca por "dune", em inglês |
| `jogos-vazia.json` | Busca sem nenhum resultado |

Não edite estes arquivos à mão. Se o IGDB mudar o formato das respostas, rode o script de novo.
