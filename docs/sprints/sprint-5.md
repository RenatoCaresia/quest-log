# Sprint 5 · Início, Perfil e stories

- **Período:** 14/12/2026 a 15/12/2026, pelas datas dos PRs, sem um planejamento escrito antes. A primeira fatia do Início (#108) tinha entrado na Sprint 3, com a versão B.
- **Meta:** fechar o MVP. O Início e o Perfil mostram o que a pessoa fez, e o card de story leva uma conclusão para o Instagram.

## Itens

| Issue | Item |
| --- | --- |
| #32 | QL-08 · Ver meu início e meu perfil |
| #33 | QL-09 · Compartilhar nos stories |

## Revisão

### O que foi entregue

- **QL-08:**
  - os cenários do resto (#147);
  - os números do Perfil no domínio e no banco, com as páginas e os episódios desde sempre como a soma dos anos (#148);
  - a tela do Perfil (#149);
  - no Início, as quests e as metas ativas e a faixa de resumo (#150).
- **QL-09:**
  - o Gherkin (#151);
  - o card gerado no servidor, só com a conclusão: sem XP, nível nem conquista (#152);
  - o botão na ficha do concluído, com o menu do aparelho no celular e o download no computador (#153).
- **A revisão integrada das jornadas novas** (Progredir, Acompanhar e Compartilhar) e a única correção que ela pediu: o item concluído no celular, com a largura toda abaixo da capa (#154).

### Números, no fim do MVP

- 11 histórias entregues, de QL-01 a QL-11.
- 1.774 testes de unidade e de tela no Vitest.
- 142 testes de ponta a ponta: 71, cada um em `chromium` e `celular`.
- 435 conferências do pgTAP, em 9 arquivos, para 10 migrations.
- Teste de mutação nas regras de `src/domain/`.

### O que ficou para depois

- Testar num celular de verdade a barra (S2-02), o menu de compartilhar e a ficha do concluído.
- Atualizar a CLI do Supabase para a v3.5.
- As rodadas de acabamento (`docs/acabamento.md`) e as ideias #54 a #67, #112 e #121.

## Retrospectiva das Sprints 2 a 5

Feita em 15/12/2026, no fim do MVP. A última retrospectiva tinha sido a da Sprint 1: as Sprints 2 a 5 correram em fluxo contínuo, sem uma revisão no fim de cada uma.

### O que funcionou

- **O Gherkin antes de qualquer código**, com as decisões do Renato escritas na história: quando uma regra mudou depois de vista na tela (a conquista fora do card, a ficha B), a mudança tinha um lugar certo para ser registrada.
- **As revisões integradas** acharam o que nenhum teste de uma tela só acharia: o aviso do primeiro acesso por cima do "Adicionar" e a ficha do concluído espremida no celular.
- **O banco guarda as regras** (RLS, gatilhos do XP, das conquistas e das quests), e o TDD com o teste de mutação deu segurança para mexer nas telas várias vezes.
- **O Auto-fix nos PRs** acompanhou o CI sem o Renato precisar olhar.

### O que travou

- **Na visão do Renato:** os testes instáveis e as esperas.
  - Os testes de ponta a ponta que estouravam o tempo ou liam a tela antes de o servidor gravar (#80, #98, #100, #116). A resposta foi o `esperarGravar` e, para a volta com a nota a caminho, segurar a gravação até o teste soltar (#154).
  - As rodadas longas: a suíte de ponta a ponta leva uns 10 minutos, e com a memória cheia os testes passam do tempo e parecem falhar.
- Pontos de atenção que apareceram no caminho:
  - o Docker parou mais de uma vez no meio dos testes;
  - a CLI v3.4 do Supabase gravava uma versão do PostgREST que não existe, e o Supabase local não subia;
  - sem retrospectiva por sprint, quatro sprints se acumularam numa só.

### O que o Renato mais gostou

A barra de fitas VHS e o card de story.

### Como ficaram as ações da Sprint 1

1. **Sprints de 1 semana:** as Sprints 2 a 5 tiveram menos de uma semana cada, mas sem começo e fim marcados.
2. **Não abrir o `.env.local` na tela:** seguida.
3. **O bug da URL do Supabase na prévia vira teste:** não foi feita, e não entrou nas ações de agora.
4. **Ideia nova vira issue com o label `ideia`:** seguida (#112, #121).
5. **A rotina depois de cada merge:** seguida.

### Ações para depois do MVP

1. **Retrospectiva por sprint.** Cada sprint termina com a revisão e a retrospectiva no seu arquivo em `docs/sprints/`, sem acumular.
2. **Planejar cada sprint antes.** O período, a meta e os itens são escritos no arquivo da sprint antes de começar, como nas Sprints 0 a 2.
