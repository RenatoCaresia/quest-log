# Sprint 3 · Gerenciar e progredir

- **Período:** 06/12/2026 a 10/12/2026, pelas datas dos PRs. A sprint não teve um planejamento escrito antes: as histórias entraram uma depois da outra, assim que a anterior fechava.
- **Meta:** o backlog deixa de ser só uma lista. A pessoa muda o status, dá nota, marca o favorito, filtra, acompanha o progresso dentro do item e ganha XP e níveis.

## Itens

| Issue | Item |
| --- | --- |
| #28 | QL-04 · Gerenciar o backlog |
| #29 | QL-05 · Ganhar XP e subir de nível |
| #58 | QL-10 · Acompanhar o progresso dentro do item |
| #69 | QL-11 · Ver o que está em alta na busca |

## Revisão

### O que foi entregue

- **QL-04:** o status e a página do item (#93), a nota e o favorito (#94) e os filtros do Backlog (#96).
- **QL-05:** o XP no domínio e no banco (#101) e, na tela, o aviso de XP, a confirmação de desmarcar e o chip do nível (#102).
- **QL-10:** o progresso no domínio e no banco (#103) e, na tela, os números do TMDB e da Open Library e o progresso no card (#104).
- **A versão B do protótipo** (decidida em 08/12): a ficha com o último visto em destaque e o Desfazer (#107), o Início com o "Continue de onde parou" e o nível (#108), concluir e avaliar pela ficha (#109, #110) e a nota do público (#111).
- **A revisão integrada de Retomar e Concluir** (#113, `docs/revisao-integrada.md`), com as correções:
  - o aviso do primeiro acesso, que cobria o "Adicionar" no notebook (#114);
  - o próximo episódio no card do Backlog (#115);
  - o primeiro acesso, que some para quem já concluiu um item (#117);
  - o "Salvando antes de voltar…" na ficha (#124);
  - a meia estrela de 24 px no celular (#125).
- **QL-11:** o Gherkin (#118), a autoria antes do ano (#119), as fontes e a rota `/api/em-alta` (#120) e a tela (#123).
- **A dica dos livros na busca** (#122): sem nenhum livro, a busca sugere o título original ou o autor.
- **Os testes:** o `esperarGravar`, o `npm run e2e:local`, o Stryker e o pgTAP isolado (#99).

### O que ficou para depois

- Uma fonte de livros em português: a ideia #121.
- Escolher a edição de um livro: a ideia #112.
- As ideias de design da Busca e do Backlog: `docs/acabamento.md`.
