# Sprint 6 · A primeira rodada de acabamento

- **Período:** 14/12/2026, à noite, a 16/12/2026, pelas datas dos PRs. O planejamento não foi escrito antes, como a retrospectiva anterior pedia.
- **Meta:** com o MVP entregue, passar o acabamento pelas telas que a pessoa mais usa: Início, Busca, Backlog, ficha e Quests.

## Itens

Vieram de [`docs/acabamento.md`](../acabamento.md) e de ideias do Renato durante a sprint.

| PR | Item | Decisões |
| --- | --- | --- |
| #156 | O Início em lista, com o mais recente em destaque | [QL-08](../backlog/QL-08.md) |
| #157, #158 | A Busca numa página com a prévia ao lado, e a do celular no mesmo modelo | [QL-02](../backlog/QL-02.md) |
| #159, #166 | Os ícones das mídias, Selo, e o símbolo do Backlog | [identidade visual](../identidade-visual.md) |
| #160, #163 | O Backlog: capa limpa, filtros, volta ao mesmo ponto e o card novo | [QL-04](../backlog/QL-04.md) |
| #161 | A ficha no celular com a largura toda | [QL-04](../backlog/QL-04.md) |
| #162, #165 | Quests: a janela de criar, o histórico recolhido e "Faltam 29 dias" | [QL-07](../backlog/QL-07.md) |
| #164, #169 | A comemoração com o piano elétrico, e o som e a animação em todo ganho de XP | [QL-05](../backlog/QL-05.md) |
| #167, #168 | O progresso na ficha: os atalhos de página e a grade dos episódios | [QL-10](../backlog/QL-10.md) |

## Revisão

### O que foi entregue

Os 14 PRs da tabela, do #156 ao #169. Nenhum mexeu no banco: as regras de XP, níveis, conquistas, quests e metas são as mesmas do fim do MVP.

### Números

| | Fim do MVP | Fim da Sprint 6 |
| --- | --- | --- |
| Testes de unidade e de tela | 1.774 | 1.974 |
| Testes de ponta a ponta | 142 | 154 |
| Conferências do pgTAP | 435 | 435 |

A suíte de ponta a ponta levou de 7 a 10 minutos no CI.

### O que ficou para depois

- **A tarefa Encontrar da [revisão integrada](../revisao-integrada.md)**, que fecha a rodada da Busca e do Backlog.
- **Três mutantes sobreviventes** nas regras: em `nivel.ts`, `metas.ts` e `side-quests.ts`.
- **O celular de verdade:** a barra, o menu de compartilhar, a ficha do concluído e, agora, o som e a comemoração.
- **A CLI do Supabase** na v3.5.
- **As conquistas secretas**, que esperam a lista e os níveis do Renato ([QL-06](../backlog/QL-06.md)).

## Retrospectiva

Feita em 16/12/2026.

### O que o Renato mais gostou

A comemoração com o som: a barra enchendo, o nível novo e o piano elétrico.

### O que funcionou

- **Escolher vendo.** A comemoração, o card do Backlog, o símbolo da navegação e o progresso na ficha foram escolhidos em protótipos e comparações, antes do código.
- **O processo menor para mudanças de tela**, decidido em 15/12/2026: até 5 linhas no chat, a prévia para aprovar e os testes só da tela que mudou no computador.

### O que travou

- **Na visão do Renato:** os defeitos que só apareciam no celular.
  - Concluir pela lista de status não mostrava a barra nem tocava, e as estrelas só tocavam logo depois de concluir. Os testes passavam, porque conferiam só o botão da ficha.
  - A resposta veio no #169: um teste com uma linha para cada jeito de ganhar XP e outro que mede, no celular simulado, o som que sai do navegador. Um celular de verdade continua fora dos testes.
- Pontos de atenção que apareceram no caminho:
  - a barra falhava às vezes nos testes de ponta a ponta, que tocavam antes de o Início responder (corrigido no #166);
  - a sprint começou sem o planejamento escrito.

### Como ficaram as ações da retrospectiva anterior

1. **Retrospectiva por sprint:** feita, aqui.
2. **Planejar cada sprint antes:** não foi feita. Continua valendo.

### Ação para a próxima sprint

1. **Planejar antes de começar:** o período, a meta e os itens, escritos com o Renato em `docs/sprints/sprint-7.md`, antes de qualquer código.

A Sprint 7 abre direto com as conquistas secretas (decidido em 16/12/2026). O que ficou para depois, acima, espera a vez.
