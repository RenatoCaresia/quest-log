# Revisão integrada

Ideia do Renato (08/12/2026): percorrer o fluxo inteiro no celular, no notebook e no computador, com três tarefas, para achar o que atrapalha na passagem de uma tela para outra.

## Quando

- **Retomar e Concluir: agora, depois do #111.** Elas testam o que acabou de ser feito: o progresso (QL-10), a ficha B, o Início e o concluir e avaliar. O que aparecer quebrado se corrige na hora, com um teste que falha antes.
- **Encontrar: no fim da rodada de acabamento da Busca e do Backlog** ([acabamento](acabamento.md)), porque depende da etiqueta da busca, da rolagem e do foco na volta. Escolher a edição fica como "não se aplica" até a ideia #112.

## As tarefas

1. **Encontrar.** Buscar Dom Casmurro, separar o livro da adaptação e escolher uma edição quando os dados permitirem. Abrir a ficha a partir de uma estante filtrada e voltar. Conferir os filtros, a rolagem e o foco.
2. **Retomar.** Achar Ruptura no Início. Antes do primeiro toque, ver se o card responde "Qual episódio eu assistiria agora?". Registrar o E4, corrigir o episódio e voltar ao Início. Conferir o valor novo também no Backlog. Repetir com Duna, para a página e o total.
3. **Concluir.** Marcar um filme como assistido, dar a nota 4,5 e achá-lo em "Concluídos". Testar a volta logo em seguida, a recarga, o atraso e a falha ao salvar a nota. Conferir o status da obra e o XP depois de tentar de novo.

Em todas as tarefas, conferir:

- os filtros disponíveis e escolhidos, os dois usos do coração, os títulos longos, as obras sem capa e os estados vazios;
- os títulos guardados no primeiro acesso;
- no celular, os alvos de toque e se a barra de baixo deixa as ações à vista;
- no computador, todos os controles pelo teclado, e o foco visível na volta à lista.

## Onde cada teste roda

| Plataforma | Ambiente | Quem |
| --- | --- | --- |
| Celular | emulação do Pixel 7 no Playwright (o projeto `celular`) | Claude |
| Notebook | navegador redimensionado para 1366×768 | Claude |
| Computador | navegador redimensionado para 1920×1080 | Claude |
| Celular de verdade | aparelho físico, na prévia | Renato, junto da pendência da barra (S2-02) |

O app roda no computador, com uma conta de teste no Supabase local. O atraso e a falha ao salvar são simulados no Playwright, segurando ou derrubando a gravação.

## O que depende de ver uma pessoa usando

O Claude descreve o que a tela mostra, mas não o que alguém entende. Ficam para observar uma pessoa usando:

- se o card do Início diz, no primeiro olhar, qual é o próximo episódio;
- se o filtro preenchido parece escolhido;
- se dá para escolher o Dom Casmurro certo pela etiqueta.

## Já dá para adiantar

- **Retomar:** o card do Backlog mostra "T1 E3" e não diz se o E3 foi o último visto ou o próximo. O Início e a ficha já dizem "Último visto · T1 E3" e "Próximo · T1 E4"; no Backlog, a pessoa precisa deduzir. O texto é escolha do Renato. (Antes da rodada, esta nota dizia que era no Início; a revisão mostrou que é no Backlog.)

## Retomar e Concluir: o resultado (08/12/2026)

O relatório, com as capturas, está numa página privada do Renato. Das 50 conferências nas três larguras, 35 funcionam como esperado: Retomar e Concluir dão certo do começo ao fim, a nota que falha grava de novo no "Tentar novamente" e o XP fecha certo.

- **Bloqueio, no notebook:** no primeiro acesso, o aviso de adicionado cobria o "Adicionar" do resultado seguinte, e o clique não chegava ao botão. Corrigido em 09/12/2026: o aviso aparece na barra de baixo, no lugar do contador (decisão na [S2-01](backlog/S2-01.md)).
- **Ajustes pequenos:**
  - o card do Backlog com o "T1 E5" sem rótulo;
  - o "← Backlog" que espera a nota gravar sem dar sinal. Corrigido em 09/12/2026: com uma gravação da ficha a caminho, a volta mostra "Salvando antes de voltar…" e só sai quando ela termina; se falhar, fica na ficha (decisão na [QL-04](backlog/QL-04.md));
  - a meia estrela com 17 px de largura no celular. Corrigido em 09/12/2026: no celular, a "Sua nota" fica abaixo da capa, com a largura toda, e cada meia estrela tem 24 px (decisão na [QL-04](backlog/QL-04.md)).
- **Já no [acabamento](acabamento.md):** o foco na volta à lista e o título de duas linhas na grade.
- **Decisões do Renato:**
  - se o primeiro acesso deixa de aparecer para quem já concluiu ou avaliou algo;
  - o texto do card do Backlog.
- **Depende de uma pessoa:**
  - ler o card do Início de relance;
  - tocar a meia estrela;
  - a espera do "← Backlog" numa rede de verdade;
  - o celular físico (S2-02).

## A entrega

Uma página privada com os resultados por plataforma. Para cada problema: a tarefa afetada, os passos para reproduzir, o ajuste recomendado e o ambiente do teste, com capturas quando ajudam a decidir a correção.
