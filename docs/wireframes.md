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

A barra do app é um componente só, usado em todas as telas de dentro do app: [abrir](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-topo). Em 03/12/2026 ela virou a estante de locadora, com lombadas de fita VHS, e a busca virou uma prateleira de capas VHS que desce da barra (ver [S2-02](backlog/S2-02.md) e [Fitas VHS](identidade-visual.md#fitas-vhs)). No Tweak "modo", a opção "Demonstração" deixa clicar sem trocar de tela.

Dá para clicar pelas telas no modo de apresentação (Play): a barra navega entre Início, Backlog, Quests, Busca e Perfil, as abas e os filtros funcionam, o primeiro acesso só libera o botão depois de 3 itens, o card de story tem chaves para ver as versões sem capa, sem nota, com conquista e com nível, e a tela 01 tem um Tweak "tela" para escolher cada estado da conta.

## Decisões de interface

- **Navegação no computador:** Início, Backlog e Quests na barra, a busca como um campo sempre visível e o perfil no canto, junto com o nível e o XP.
- **Itens em andamento mostram desde quando.** O progresso dentro do item (episódio da série, página do livro), que aparece no rascunho de celular, não está em nenhuma história do MVP. O Renato quer manter essa ideia: ela virou a história [QL-10](backlog/QL-10.md), escrita em 02/12/2026, só para livros e séries.
- **A busca mostra uma lista para a pessoa escolher,** com autor ou diretor e ano para separar versões. É um aprendizado do [spike da Open Library](spikes/s0-08-open-library.md): o primeiro resultado pode ser outra edição. Desde 03/12/2026, cada resultado é uma capa de fita VHS, com essas informações na etiqueta.
- **A nota do público aparece em estrelas de 0 a 5,** convertida da escala de cada API.
- **Quando uma API cai,** a busca mostra as outras mídias e um aviso discreto com "tentar de novo". O filtro da mídia que caiu aparece como indisponível.
- **Item que já está no backlog** aparece com o status atual no lugar do botão de adicionar.
- ~~**Concluir direto do Início,** com o XP que o item vale no próprio botão.~~ Trocado em 08/12/2026 pela versão B do [protótipo Início → ficha](https://claude.ai/artifact/3LCGosVJfg9p2yDhV3WTWE): o card abre a ficha, que mostra onde parei e conclui com confirmação ([QL-08](backlog/QL-08.md)).
- **Erro de login genérico:** "E-mail ou senha incorretos", sem dizer qual dos dois.
- **Os dados das telas são exemplos,** escolhidos para fechar com as regras: 71.500 XP dão nível 12 (Veterano) e faltam 5.500 de 12.000 XP para o nível 13; as recompensas das quests são metade do XP dos itens pedidos.

## Revisão de 01/12/2026

Depois de ver os wireframes, o Renato pediu mudanças (algumas a partir da opinião de um amigo que testou as telas):

- **Estados da conta no W-01 (QL-01):** e-mail já tem conta, confirme seu e-mail, entrar sem confirmar, esqueci a senha, link enviado e senha nova. Avisos que não são erro ficam numa caixa neutra; o vermelho fica só para erro de verdade. A tela de link enviado diz "*se existir* uma conta com esse e-mail", para a recuperação de senha não revelar quem usa o app.
- **Conquistas no formato placa:** cada conquista tem o seu ícone e a sua cor, em vez do mesmo troféu para todas. As três opções desenhadas (placa, hexágono e ficha de fliperama) ficaram no canvas, em [06b](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#artboard-wireframes-conquistas-opcoes); o Renato escolheu a placa. Em 16/12/2026, com as conquistas secretas, as placas saíram, e cada conquista passou a ser uma [estrela na cor da raridade](identidade-visual.md#elementos-de-jogo).
- **Resumo no Início:** uma faixa com itens no backlog, concluídos no ano, páginas lidas e episódios vistos, que leva ao Perfil. O Início continua respondendo "o que eu faço agora?"; o Perfil, "quanto eu já fiz?". Episódios e páginas dependem da QL-10.
- **Card de story sem XP:** quem vê o story não usa o app. Ficam a capa, o título, a nota e o logo. Em 14/12/2026, o Renato tirou também a conquista e o nível, que o wireframe ainda mostra como variações: o card fica só com a conclusão.
- **Ícone de jogo novo:** um controle com as duas pegadas, o direcional e dois botões, no lugar do desenho anterior, que não era reconhecível em tamanho pequeno.
- **O fundo escuro fica.** Ele é a base do visual CRT. Os wireframes parecem mais vazios do que o app vai ser porque ainda não têm capas de verdade.

## O que os wireframes deixaram em aberto

- **Recompensa de quest com "qualquer mídia":** a regra dizia "metade do XP base dos itens pedidos", mas sem uma mídia não existe um XP base. Decidido na S0-11: metade da soma do XP dos itens que contarem, "a calcular" até completar.
- **Títulos dos níveis:** as telas mostram "Veterano" no nível 12, mas os títulos são provisórios e vão ser revistos (ver "Para revisar depois" nas [regras do jogo](regras-do-jogo.md#para-revisar-depois)).
- **Versão para celular:** a tela Início e o card de story já têm um rascunho de celular na página Identidade visual do canvas. Em 02/12/2026 o Renato decidiu inverter a ordem: o app é pensado **primeiro para o celular**, e o computador vira a adaptação. As telas da Sprint 2 ganham wireframes de celular na página [Wireframes · celular](https://claude.ai/artifact/5kyBj7eJC4b5su6QwTfKwk#page-celular) ([S2-02](backlog/S2-02.md)).
