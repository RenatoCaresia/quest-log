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

## As jornadas novas: o resultado (14/12/2026)

Com a QL-09, as histórias do MVP estão entregues. A segunda rodada percorreu, juntas, as telas que vieram depois da primeira: as conquistas, as quests e as metas, o Início completo, o Perfil e o card de story. Rodou no celular emulado, no notebook e no computador, com uma conta nova em cada um, no Supabase local e com o build.

As tarefas:

1. **Progredir.** Criar a quest "Concluir 1 filme em 7 dias" e a meta de 1 livro no ano. Concluir Matrix, ver o aviso e seguir pelo "Ver em Quests". Ler Duna até a página 120 e concluir.
2. **Acompanhar.** Marcar dois episódios de Duna: A Profecia. Ir do Início ao Perfil pela faixa de resumo e conferir os números com o Backlog. Desmarcar Matrix e conferir tudo de novo.
3. **Compartilhar.** Dar 4,5 a Duna e gerar o card com a nota ainda gravando. Gerar com o servidor falhando e tentar de novo. Gerar o card de um título longo.

**O que funciona nas três larguras:**

- **Progredir:**
  - a quest e a meta aparecem no Início;
  - Matrix dá +500 XP, o nível 2, a quest (+250 XP), o Primeiro Passo e a Missão Cumprida, e o "Ver em Quests" leva à quest completada;
  - Duna completa a meta (+750 XP) e chega ao nível 3;
  - o Perfil mostra 2 de 10 conquistas, com os placares certos.
- **Acompanhar:**
  - a faixa do Início, o Perfil e o Backlog contam o mesmo: 3 itens, 2 concluídos, 120 páginas e 2 episódios;
  - desmarcar Matrix avisa que tira 750 XP, a quest volta a ficar ativa, as conquistas ficam (regra de 10/12/2026), e os números se recontam.
- **Compartilhar:**
  - com a nota ainda gravando, o card espera e sai com 4,5 estrelas;
  - a falha mostra o aviso, e o "tentar de novo" gera o card e tira o aviso;
  - o título longo cabe em 3 linhas, com reticências, e o nome do arquivo para em 60 letras;
  - o botão some ao desmarcar a conclusão;
  - no computador, o Tab vai da nota ao botão do card e depois ao "Mudar status".

**Ajuste, no celular:** depois de concluir, o resultado e o botão do card ficavam na coluna estreita ao lado da capa, enquanto a "Sua nota" ocupava a largura toda (P6). "Quest completada: Concluir 1 filme em 7 dias · +250 XP" quebrava em 6 linhas, o "Compartilhar nos stories" quebrava em duas, e o "Ver no Perfil" e o botão do card ficavam abaixo da dobra. Corrigido em 14/12/2026: no item concluído, o resultado, a nota, o botão do card e o "Mudar status" descem para baixo da capa, com a largura toda (decisão na [QL-04](backlog/QL-04.md)).

**Para conferir na prévia:**

- o tempo do card: no build local, com três testes ao mesmo tempo e a nota segurada por 2,5 s, ele levou de 5,6 a 9,6 s;
- o card de um item com capa, que as fontes falsas não têm.

**Depende de uma pessoa:** o menu de compartilhar de um celular de verdade e a barra (S2-02).

## A entrega

Uma página privada com os resultados por plataforma. Para cada problema: a tarefa afetada, os passos para reproduzir, o ajuste recomendado e o ambiente do teste, com capturas quando ajudam a decidir a correção.
