# Wireframes

As 8 telas do MVP, pensadas primeiro para o computador e já com a [identidade visual](identidade-visual.md). Elas estão no canvas de design, na página **Wireframes · desktop**, que só abre para quem tiver acesso compartilhado. Fechar esta página fecha a issue S0-10.

Os wireframes são uma base para conversar e codar, não uma especificação fechada: o layout pode mudar quando a tela virar código. As regras do jogo continuam valendo só a partir de [`regras-do-jogo.md`](regras-do-jogo.md).

## As telas

| # | Tela | Histórias | Link no canvas |
| --- | --- | --- | --- |
| 01 | Entrar e criar conta | QL-01 | [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-w01-entrar) |
| 02 | Primeiro acesso | QL-01, QL-03 | [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-w02-primeiro-acesso) |
| 03 | Início | QL-08, QL-05, QL-07 | [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-w03-inicio) |
| 04 | Busca | QL-02, QL-03 | [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-w04-busca) |
| 05 | Backlog | QL-04, QL-09 | [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-w05-backlog) |
| 06 | Perfil | QL-08, QL-06 | [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-w06-perfil) |
| 07 | Quests e metas | QL-07 | [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-w07-quests) |
| 08 | Card de story (1080 × 1920) | QL-09 | [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-w08-story) |

A barra do app é um componente só, usado em todas as telas de dentro do app: [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-topo).

Dá para clicar pelas telas no modo de apresentação (Play): a barra navega entre Início, Backlog, Quests, Busca e Perfil, as abas e os filtros funcionam, o primeiro acesso só libera o botão depois de 3 itens, e o card de story tem chaves para ver as versões sem capa e sem nota.

## Decisões de interface

- **Navegação no computador:** Início, Backlog e Quests na barra, a busca como um campo sempre visível e o perfil no canto, junto com o nível e o XP.
- **Itens em andamento mostram desde quando.** O progresso dentro do item (episódio da série, página do livro), que aparece no rascunho de celular, não está em nenhuma história do MVP. O Renato quer manter essa ideia: ela vira uma história nova, a QL-10, ainda a escrever.
- **A busca mostra uma lista para a pessoa escolher,** com autor ou diretor e ano para separar versões. É um aprendizado do [spike da Open Library](spikes/s0-08-open-library.md): o primeiro resultado pode ser outra edição.
- **A nota do público aparece em estrelas de 0 a 5,** convertida da escala de cada API.
- **Quando uma API cai,** a busca mostra as outras mídias e um aviso discreto com "tentar de novo". O filtro da mídia que caiu aparece como indisponível.
- **Item que já está no backlog** aparece com o status atual no lugar do botão de adicionar.
- **Concluir direto do Início,** com o XP que o item vale no próprio botão.
- **Erro de login genérico:** "E-mail ou senha incorretos", sem dizer qual dos dois.
- **Os dados das telas são exemplos,** escolhidos para fechar com as regras: 71.500 XP dão nível 12 (Veterano) e faltam 5.500 de 12.000 XP para o nível 13; as recompensas das quests são metade do XP dos itens pedidos.

## O que os wireframes deixaram em aberto

- **Recompensa de quest com "qualquer mídia":** a regra dizia "metade do XP base dos itens pedidos", mas sem uma mídia não existe um XP base. Decidido na S0-11: metade da soma do XP dos itens que contarem, "a calcular" até completar.
- **Títulos dos níveis:** as telas mostram "Veterano" no nível 12, mas os títulos são provisórios e vão ser revistos (ver "Para revisar depois" nas [regras do jogo](regras-do-jogo.md#para-revisar-depois)).
- **Versão para celular:** a tela Início e o card de story já têm um rascunho de celular na página Identidade visual do canvas. As outras telas ganham versão de celular quando forem codadas.
