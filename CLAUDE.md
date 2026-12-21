@AGENTS.md

# Quest Log: como trabalhamos

O Quest Log é um backlog gamificado de filmes, séries, jogos e livros: o projeto de portfólio do Renato Caresia, com a assinatura Astralyze, o nome que ele dá aos projetos dele. Ela ainda não é uma empresa: nenhum texto do app a apresenta assim (21/12/2026). Escreva tudo em português do Brasil: conversa, código, testes, commits e docs. O Renato prefere que o Claude execute, e não que explique como fazer.

Este arquivo resume os acordos de trabalho feitos com o Renato desde a Sprint 0. Acordos novos sobre o processo entram aqui no mesmo PR.

## Estratégia atual (desde 05/12/2026)

Terminar o MVP funcional primeiro e cuidar do design aos poucos, em rodadas de acabamento.

- Telas novas usam os componentes, os tokens e o checklist de design que já existem, sem explorações de visual.
- Ideias de design viram uma lista para as rodadas de acabamento.
- O que estiver quebrado se corrige na hora.

## Quanto processo cada mudança pede (decidido em 15/12/2026)

| Tipo de mudança | Antes do código | Testes |
|---|---|---|
| **Só visual:** cor, espaço, ícone, texto, posição | Nada | Ajustar os que quebrarem |
| **Como a tela funciona:** clique, teclado, navegação | Até 5 linhas no chat com o que muda; perguntar só o que for decisão do Renato | Os do caminho principal |
| **Regra do jogo, dados ou banco** | Gherkin aprovado e TDD | Completos, com a mutação |

Nas mudanças de interface:

- Atualize o Gherkin no mesmo PR, de forma breve. O Renato aprova a mudança de interface na prévia, sem aprovação separada do Gherkin.
- No computador, rode só os testes da tela que mudou. O CI roda o resto.
- Capturas: uma no computador e uma no celular. Outras larguras, só quando o layout mudar nelas.
- Junte os ajustes pequenos num PR só.

## Antes de codar: o Gherkin

- Toda regra nova do jogo, dos dados ou do banco começa por um Gherkin em português, escrito **com o Renato** e aprovado por ele antes de qualquer código (`docs/features/`, modelo em `docs/features/_modelo.feature`).
- Uma decisão de regra que não estiver escrita em lugar nenhum é perguntada antes de escrever o Gherkin, com a opção recomendada primeiro.
- As decisões do Renato vão para a história em `docs/backlog/<id>.md`, com a data.

## Regras do jogo

`docs/regras-do-jogo.md` é a fonte da verdade da gamificação: XP, níveis, status, conquistas, quests e metas.

**Não invente regras de gamificação.** Se um valor ou um comportamento não estiver definido lá, pergunte ao Renato e registre a resposta no arquivo antes do TDD.

## TDD e testes

A estratégia completa está em `docs/testes.md`. O essencial:

- **Regras de negócio** (`src/domain/`, funções puras) nascem de TDD:
  - **Red:** UM teste falhando pelo motivo certo (a asserção, e não um erro de import ou de compilação).
  - **Green:** o mínimo para passar.
  - **Refactor:** só com tudo verde.
  - Cada fase tem seu commit (`red:`, `green:`, `refactor:`). Mostre ao Renato a saída do Red e do Green na hora só para uma regra ou um comportamento novo. Nas variações do que já existe, mantenha um commit por fase e resuma a saída no fim.
- **Componentes de tela** entram como commits `feat:` seguidos de `test:`.
- **Todo bug vira primeiro um teste que falha**, e a correção é um `fix:`.
- **Nome dos testes:** `metodo_Cenario_ResultadoEsperado`, com comentários Arrange / Act / Assert.
- **Variações de uma regra** ficam nos testes de unidade ou no pgTAP. Cubra cada linha da tabela de decisão (`it.each` na unidade) e os valores-limite (o exato, um abaixo e um acima).
- **Ponta a ponta** cobre o caminho principal de cada jornada e o que só aparece no navegador.
- **Ferramentas:**
  - APIs externas simuladas com MSW.
  - Playwright e axe no ponta a ponta. O projeto `chromium` roda tudo e o `celular` roda os casos com `@celular`, conforme `docs/testes.md`.
  - Banco com pgTAP em `supabase/tests/database/`.
- **Teste instável é problema a corrigir.** Nunca rode de novo até passar.
- **Ponta a ponta com a tela otimista:** toda ação que grava por uma Server Action e depois recarrega, navega ou confere o banco espera a gravação com `esperarGravar` (`e2e/apoio/backlog.ts`).
- **Ponta a ponta com as fontes:** os números do progresso vêm de um TMDB e de uma Open Library de mentira (`e2e/apoio/fontes-falsas.mjs`), que o Playwright sobe. Um `npm run dev` que já estava rodando não recebe os endereços delas: pare-o antes.
- **Teste de mutação:** ao fechar uma história que mexe em `src/domain/`, rode `npm run test:mutacao`. Cada mutante sobrevivente vira um teste, num commit `test:`.

Comandos (os mesmos do CI):

```
npm run lint
npm run typecheck
npm test
npm run build
npx supabase start          # Supabase local, precisa do Docker
npx supabase test db        # testes do banco
npm run test:e2e            # ponta a ponta, com o app apontando para o Supabase local
```

No seu computador, há também:

```
npm run e2e:local           # o mesmo job do CI: Supabase, migrations, pgTAP, build e Playwright
npm run test:mutacao        # o Stryker nas regras de src/domain/ (uns 7 minutos, fora do CI)
```

Rode o que a mudança toca antes de subir. O CI confere tudo de novo em cada PR, uma vez só, com o ponta a ponta dividido em três máquinas. Um PR só de documentos (`docs/` e arquivos `.md`) pula o ponta a ponta (decidido em 18/12/2026).

## Sprints

Cada sprint tem um arquivo em `docs/sprints/` (decidido em 15/12/2026, na retrospectiva das Sprints 2 a 5):

- **Antes de começar:** o período, a meta e os itens, escritos com o Renato.
- **Durante a sprint**, registre as decisões em `docs/backlog/<id>.md` e no arquivo da sprint (`docs/sprints/sprint-<n>.md`). Atualize “Onde paramos” só no PR que fecha a sprint.
- **No fim:** a revisão (o que foi entregue e o que ficou para depois) e a retrospectiva, no mesmo arquivo, sem acumular sprints.

## Commits, PRs e prévias

- **Prefixos dos commits:** `red:`, `green:`, `refactor:`, `test:`, `feat:`, `fix:`, `docs:`, `ci:`, `chore:`.
- **Autoria:** os commits saem só com o nome do Renato, sem a linha `Co-Authored-By` do Claude, e o corpo dos PRs sai sem o rodapé "Generated with Claude Code" (decidido em 07/12/2026).
- **Um branch por fatia** (`feat/…`, `fix/…`, `docs/…`), nunca direto no `main`, e um PR por fatia. Nada de force push. Mantenha no máximo dois PRs abertos ao mesmo tempo, em áreas diferentes.
- **Corpo do PR** conforme o modelo em `.github/pull_request_template.md`. Inclua o que muda, os testes e o checklist de design. Quando houver teste manual, escreva os passos numerados em “Para testar na prévia”.
- **Prévia manual** só quando mudar algo que a pessoa vê ou usa. O Renato testa na prévia da Vercel em `https://quest-log-git-<branch>-caresia-labs.vercel.app`. PRs de documentação, dependências, CI ou refatoração sem mudança de tela ou de uso podem ser juntados sem prévia manual, com o CI verde e a autorização do Renato.
- **Antes de pedir para juntar**, no branch do PR, rode `git fetch origin` e `git merge origin/main`. Espere o CI ficar verde no último commit.
- **Juntar:** só junte um PR quando o Renato mandar juntar. Depois de juntado, lembre ele de rodar `git switch main`, `git pull` e `git branch -d <branch>`.
- **Fim de etapa:** uma etapa grande termina com um parágrafo "📘 Conceito aplicado", explicando o conceito usado.

## Banco (Supabase)

- **Migrations:** cada uma em `supabase/migrations/`, com o teste pgTAP antes, em `supabase/tests/database/`. O banco garante as regras (RLS, permissões por coluna, gatilhos), e não só a tela: uma Server Action é um endpoint público.
- **Ambientes:** a prévia usa o projeto **quest-log-staging** (`fibqzdsbnmxihfzvqhil`), e a produção usa o outro projeto.
- **Supabase local sem tabelas:** um Supabase local recém-criado pode subir sem nenhuma migration aplicada, e aí todo teste que cria conta falha. O `npm run e2e:local` já aplica as que faltam. À mão: confira com `npx supabase migration list` e aplique com `npx supabase migration up`, que na CLI v3 vai para o local.
- **Quem roda os comandos do Supabase é o Claude** (decidido em 18/12/2026), no staging e na produção, sem pedir ao Renato. Antes de cada `db push`, ele lista o que falta e só segue se for exatamente a migration do PR. Se aparecer outra, ou se o comando pedir a senha do banco, ele para e avisa.
- **Antes de testar a prévia de um PR com migration:** aplicar no staging, **com o branch do PR baixado**:
  ```
  npx supabase link --project-ref fibqzdsbnmxihfzvqhil
  npx supabase migration list --remote
  npx supabase db push --remote --yes
  ```
  Na CLI v3, `db push` sem `--remote` vai para o Supabase local.
- **Quando a migration vai para a produção** (decidido em 18/12/2026, depois de dois PRs juntados antes dela): sempre antes de o PR ser juntado, porque a Vercel publica o `main` na hora. Depois, o terminal volta a ser ligado ao staging.
  - **A que só acrescenta** (uma tabela, uma coluna opcional, uma função ou uma permissão nova) vai assim que o CI do PR passar, antes do teste do Renato. O app publicado continua funcionando com ela.
  - **A que muda ou apaga** (tira ou renomeia algo, aperta uma regra, troca uma função ou um gatilho que o app publicado usa, mexe nos dados) espera a aprovação da prévia. O corpo do PR começa com "⚠️ Não junte ainda: falta a migration na produção", e o aviso só sai depois de aplicada.
  - **Na dúvida,** é da segunda. O corpo do PR diz qual das duas é, e por quê.
  - **Uma correção na migration depois de aplicada** é uma migration nova: a que já rodou não muda mais.
- **A senha do banco**, se algum comando pedir, é digitada só pelo Renato, no terminal dele.

## Next.js 16 (leia `node_modules/next/dist/docs/` antes de mexer)

- **`cacheComponents` ligado:** dado de quem entrou fica dentro de `<Suspense>`, com `await connection()`.
- **Rotas com parâmetro:** a barra do app lê o endereço (`usePathname`). Uma página toda dinâmica usa `export const instant = false`, como em `src/app/(app)/backlog/[id]/page.tsx`.
- **`redirect()` dentro de `Suspense`:** funciona. Mas um `Link` para uma página que já desviou pode reaproveitar o desvio guardado no navegador. Veja o `<a>` do "Ir para o Início" no primeiro acesso.

## Design

- **Referências:** princípios em `docs/principios-de-design.md`, com o checklist no modelo de PR, e identidade visual em `docs/identidade-visual.md` (cores, fitas VHS, coração ametista, estrelas).
- **CSS de cada tela.** Antes de mexer, consulte a documentação de CSS do Next.js 16 em `node_modules/next/dist/docs/`. Ao alterar uma tela, mova as regras dela de `src/app/globals.css` para um arquivo ao lado da tela, no mesmo PR. Por exemplo, importe `Tela.module.css` com `import estilos from "./Tela.module.css"` e use `className={estilos.titulo}`. Não abra um PR só para mover todo o CSS.
- **Escalas:** espaço 4, 8, 12, 16, 24, 32, 40, 48 e 64 (`var(--espaco-N)` e as classes do Tailwind); texto pelos tokens `text-micro` a `text-display`.
- **Regras de UX** (decidido em 17/12/2026): toda mudança de interface, nova ou de ajuste, segue as dez regras de `docs/principios-de-design.md`, "Regras de UX", e o PR responde ao checklist delas. Em resumo: sem clique a mais, resposta na hora em todos os lugares que mostram o dado, um lugar só marcado na navegação, uma grade só com título em toda seção, o esqueleto padrão em toda espera, ícone do tamanho do texto ao lado, datas honestas e corrigíveis, prazo em calendário, estado escolhido na hora da ação e conta que a pessoa edita e apaga. Uma tela existente que for mexida e ainda não seguir uma regra é corrigida no mesmo PR, se for pequeno; se não, vira um item no documento.
- **Alvos de toque:** pelo menos 44 px.
- **Acessibilidade:** a cor nunca vai sozinha, o foco é sempre visível, e o leitor de tela lê o mesmo que se vê.
- **Wireframes:** no canvas de design (links em `docs/wireframes.md`).

## Segurança

- Nunca mande chaves nem senhas no chat; cubra as chaves nos prints.
- Segredos só no `.env.local` e nas variáveis de ambiente da Vercel. As chaves de API ficam na máquina do Renato.
- O Claude nunca digita senhas nem códigos de verificação.
- Pergunte antes de comentar em PRs ou de fechar PRs no repositório.
- O arquivo da fonte Star Avenue nunca entra no repositório.
- Não rode `npm audit fix --force`.
- Mudanças de configuração (Vercel, Supabase, GitHub, CI) precisam do OK explícito do Renato.
- Downloads precisam de permissão explícita.

## Onde paramos (atualize só no PR que fecha a sprint)

- **Sprints 0 a 2:** concluídas.
- **Sprint 3, concluída** (`docs/sprints/sprint-3.md`):
  - **QL-04 (gerenciar o backlog):** concluída em 07/12/2026, em três PRs: status e página do item (#93), nota e favorito (#94) e os filtros (#96). Em 21/12/2026, o Backlog passa a abrir em Na lista e as conclusões ficam em Minha estante (ver `docs/backlog/QL-04.md`).
  - **QL-05 (XP e níveis):** concluída em 07/12/2026, em dois PRs: o domínio e o banco (#101) e a tela (#102).
  - **QL-10 (progresso dentro do item):** concluída em 07/12/2026, em dois PRs: o domínio e o banco (#103) e a tela, com os números do TMDB e da Open Library e o progresso no card (#104).
  - **Versão B do protótipo Início → ficha (decidida em 08/12/2026):** a ficha da QL-10 (#107) e a primeira fatia da QL-08, com o "Continue de onde parou" e o nível no Início (#108).
  - **Ajuste de concluir e avaliar pela ficha (decidido em 08/12/2026):** o verbo de cada mídia, o resultado no lugar do botão e a nota com o número, o "Salvando…" e o dedo (#110), e a nota do público da fonte com o aviso na volta (#111).
  - **Revisão integrada de Retomar e Concluir:** feita em 08/12/2026 (`docs/revisao-integrada.md`). O bloqueio do notebook, o aviso do primeiro acesso por cima do "Adicionar", foi corrigido em 09/12/2026.
  - **O próximo episódio no card do Backlog** ("Próximo · T1 E6", decidido em 09/12/2026): #115.
  - **O primeiro acesso some para quem já concluiu um item** (decidido em 09/12/2026): #117.
  - **QL-11 (em alta na busca vazia):** concluída em 09/12/2026, em quatro PRs: o Gherkin (#118), a autoria antes do ano (#119), as fontes e a rota `/api/em-alta` (#120) e a tela, com as fileiras, o atalho do painel no computador e o primeiro acesso (#123). Os jogos são os mais marcados como "quero jogar" na IGDB, sem os eróticos.
  - **A dica dos livros na busca** (decidida em 09/12/2026): sem nenhum livro, a busca sugere o título original ou o autor (#122). Uma fonte de livros em português fica para a issue #121.
  - **O "Salvando antes de voltar…" na ficha** (P3 da revisão, decidido em 09/12/2026): com uma gravação a caminho, o "← Backlog" e o "← Início" esperam com o aviso; se ela falhar, a pessoa fica na ficha (#124).
  - **A meia estrela no celular** (P6 da revisão, decidido em 09/12/2026): a "Sua nota" fica abaixo da capa, com a largura toda, e cada meia estrela tem 24 px (#125).
  - **Achado no P6:** num celular de 360 px, o campo da página do livro passava da caixa do progresso e alargava a tela. Corrigido em 14/12/2026: os campos encolhem até caber.
- **Sprint 4, concluída** (`docs/sprints/sprint-4.md`):
  - **QL-06 (conquistas):** concluída em 10/12/2026, em quatro PRs: o Gherkin (#131), o domínio e o banco, com as retroativas e o fuso na conta (#132), a tela, com o aviso junto do XP e as placas no Perfil (#133), e o aviso das retroativas no Início, uma vez só (#134).
  - **QL-07 (side quests e metas):** concluída em 11/12/2026, em cinco PRs: o Gherkin (#135), as side quests no domínio e no banco (#136), a tela das side quests (#138), as metas anuais no domínio e no banco (#139) e a tela das metas, com as páginas lidas no ano e os anos passados embaixo (#140).
  - **A fita nova da barra do celular** (desenhada pelo Renato, 11/12/2026): a carcaça da foto e os carretéis do pacote `quest-log-vhs-360`, que giram só na fita da tela atual (#141).
  - **Quatro fitas e a linha da busca no celular** (decidido em 14/12/2026): o Gherkin (#144) e a barra, com o campo que abre com um toque ou um arrasto na linha e leva à Busca.
- **Sprint 5, concluída** (`docs/sprints/sprint-5.md`), com a retrospectiva das Sprints 2 a 5 (15/12/2026):
  - **QL-08 (Início e Perfil):** concluída em 14/12/2026, em cinco PRs: a primeira fatia do Início (#108), os cenários do resto (#147), os números do Perfil no domínio e no banco, com as páginas e os episódios desde sempre como a soma dos anos (#148), a tela do Perfil (#149) e, no Início, as quests e as metas ativas e a faixa de resumo.
  - **QL-09 (card de story):** concluída em 14/12/2026, em três PRs: o Gherkin (#151), o card gerado no servidor, sem XP, nível nem conquista (#152), e o botão na ficha do concluído, com o menu do aparelho no celular e o download no computador.
  - **Revisão integrada das jornadas novas** (Progredir, Acompanhar e Compartilhar), feita em 14/12/2026 (`docs/revisao-integrada.md`). O único ajuste, o item concluído no celular com o resultado e o botão do card na coluna estreita, foi corrigido no mesmo dia: tudo o que vem depois do status desce para baixo da capa (#154).
- **O MVP está entregue:** as 11 histórias, de QL-01 a QL-11. A próxima sprint começa pelo planejamento, em `docs/sprints/`.
- **Rodadas de acabamento:** as ideias de design em `docs/acabamento.md`. A revisão integrada fecha a rodada da Busca e do Backlog com a tarefa Encontrar.
- **Sprint 6 (acabamento), concluída** (`docs/sprints/sprint-6.md`), com a revisão e a retrospectiva (16/12/2026):
  - **Os ícones das mídias, a Linha D, Selo** (decidido em 15/12/2026): trocados em todo o app, incluindo o card de story e as quatro placas das mídias no Perfil. Nos símbolos da navegação, só o do Backlog mudou, no mesmo dia: três lombadas numa prateleira.
  - **O Início em lista** (a opção B do modelo, aprovada em 14/12/2026): "Em andamento" com o mais recente em destaque, na ordem do que avançou por último (a data de início ou a do último progresso salvo), e o nível, as quests e o resumo ao lado no computador. As decisões em `docs/backlog/QL-08.md`.
  - **A Busca do computador numa página, com a prévia ao lado** (15/12/2026): substitui o painel que descia da barra. As decisões em `docs/backlog/QL-02.md`.
  - **A Busca do celular, do mesmo modelo** (15/12/2026): os filtros com o "Tudo", a mídia por escrito, a ficha ao tocar num título salvo e o botão de fechar.
  - **O Backlog, primeira parte** (15/12/2026): a capa só com a arte e a luz, sem a lombada, os filtros da Busca com "Tudo", o menu de anos, "Limpar filtros" e a volta da ficha ao mesmo ponto. As decisões em `docs/backlog/QL-04.md`.
  - **A ficha no celular com a largura toda** (15/12/2026): ao lado da capa, só o título e os dados; o progresso, a pergunta, o XP, a nota e os botões ficam embaixo, em qualquer status, e a barra do progresso voltou a aparecer. As decisões em `docs/backlog/QL-04.md`.
  - **A tela de Quests, mais limpa** (15/12/2026): criar uma quest ou uma meta abre uma janela, as ativas ficam lado a lado, as encerradas recolhidas em "Histórico", e as metas logo abaixo. As decisões em `docs/backlog/QL-07.md`.
  - **O card do Backlog e a borda do botão secundário** (15/12/2026): escolhidos na comparação, antes e depois. O status com o coração, o título, onde parou ou a nota e, por último, a data, na mesma ordem nas duas telas, e a borda mais clara no app inteiro. As decisões em `docs/backlog/QL-04.md`.
  - **A comemoração de concluir** (15/12/2026): a animação e o som, o piano elétrico, escolhidos num protótipo. O XP, o nível, as quests, as metas, as conquistas e a primeira nota entram na mesma barra, e o som vem ligado, com o botão na caixa. As decisões em `docs/backlog/QL-05.md`.
  - **"Faltam 29 dias" nas quests e nas metas** (15/12/2026): sem contar hoje, com a data embaixo, na tela de Quests e no Início. As decisões em `docs/backlog/QL-07.md`.
  - **O progresso na ficha, os atalhos de página e a grade dos episódios** (15/12/2026): "Corrigir episódio" abre as temporadas e os episódios, com os vistos marcados. No livro, o −, o + e +5, +10, +20 e +50 somam no campo, e o botão grava. A barra do progresso continua como estava. As decisões em `docs/backlog/QL-10.md`.
  - **O som e a animação, sempre** (16/12/2026): todo ganho de XP na ficha comemora, por qualquer caminho, e as estrelas tocam em todo toque, com o botão do som na linha de "Sua nota". Um jeito novo de ganhar XP entra em `comemorar-sempre.test.tsx` e em `e2e/som-e-comemoracao.spec.ts`. As decisões em `docs/backlog/QL-05.md`.
- **Sprint 7 (as conquistas secretas), em andamento** (`docs/sprints/sprint-7.md`): sete etapas, com os cenários aprovados em 16/12/2026.
  - **O catálogo é privado e este repositório é público:** nomes, frases, condições, códigos, obras, datas e quantidades verdadeiras nunca entram em commit, PR, teste, log nem documento. Aqui, só exemplos inventados.
  - **O protótipo audiovisual:** aprovado em 16/12/2026. As decisões em `docs/backlog/QL-06.md`.
  - **O motor no banco:** pronto em 16/12/2026, sem nenhuma conquista ativa. Uma conclusão nova entra pelo gatilho `terminar_e_descobrir`, que precisa ser o último em ordem alfabética.
  - **A troca no Perfil (etapa 3):** concluída em 16/12/2026 (#174). As dez antigas saíram do banco e das telas, com o XP guardado, e entraram a seção abaixo do nível, a coleção em `/perfil/conquistas` e o detalhe. Sem nenhuma descoberta, nada na tela fala em conquistas, nem nos avisos de erro.
  - **A descoberta na ficha (etapa 4):** concluída em 16/12/2026 (#175). O status e a nota gravam por `mudar_item`, e a cena inteira, com a telinha, segue o relógio da música (`src/lib/conquistas/partitura.ts`). A migration dela fecha a leitura de `public.conquistas` e só entra na produção com a etapa 3 já publicada.
  - **Para testar a descoberta na prévia:** as conquistas inventadas de `supabase/exemplos/`, só no staging.
  - **O primeiro grupo do catálogo:** ligado na produção em 16/12/2026, pelo terminal do Renato. Os arquivos dele ficam fora deste repositório.
  - **O "Assisti de novo" (etapa 5, primeira parte):** na produção desde 16/12/2026 (#176 e #182). `ver_de_novo` registra a sessão de hoje, no máximo uma por dia de cada obra, e devolve o resultado da ação, como `mudar_item`.
  - **As temporadas (etapa 5, segunda parte):** prontas em 17/12/2026. O progresso grava por `mudar_item`, e terminar uma temporada pode descobrir. `temporadas_terminadas` guarda só a primeira vez de cada uma. O último episódio e a conclusão são duas gravações, que `juntarAsMudancas` soma numa cena só.
  - **A seguir:** os anos, as contagens, as sequências, os dias e os pares (etapa 5), o resto do catálogo, em privado, e o que a pessoa já tinha visto (etapa 7).
- **O livro com o título em português na busca** (decidido em 16/12/2026): a edição em português da Open Library dá o título, e o original aparece na prévia e na ficha. Em 18/12/2026, a busca ganhou o Google Books como segunda fonte (#121). O ISBN liga a edição à obra quando há uma única correspondência. Um volume sem vínculo usa `gb-…`, sem nota pública nem total automático de páginas. As decisões em `docs/backlog/QL-02.md`.
- **E-mails da conta (QL-01 e QL-12, 19/12/2026):** os três modelos e o [roteiro do SMTP](docs/emails-da-conta.md) estão preparados. O Renato configura e testa primeiro no staging e depois na produção. O merge não altera o painel do Supabase.
- **Depois do MVP:** as ideias das issues #54 a #67 e a #112 (escolher a edição de um livro).
- **Ajustes de 17/12/2026, achados pelo Renato no iPhone:** "Entrar" e "Criar conta" não mudam mais de altura, e no celular o formulário vem antes da apresentação (`docs/backlog/QL-01.md`). Um título que recebe o foco por código não leva contorno no toque, porque o Safari o trata como foco do teclado.
- **Os ajustes do documento de UX** (17/12/2026), dez itens de uma revisão especialista:
  - **Feitos num PR só:** o coração maior na ficha, as opções de status à vista e com resposta na hora (`docs/backlog/QL-04.md`), o Início numa grade só (`docs/backlog/QL-08.md`), o carregamento padrão em todas as telas e a navegação com um lugar só marcado.
  - **Minha conta (QL-12), primeira fatia:** trocar o e-mail e a senha, baixar os dados e excluir a conta, em `/perfil/conta` (`docs/backlog/QL-12.md`). Uma tabela nova com dado de uma pessoa entra em `meus_dados` e em `minha-conta.test.sql`, que falha até ela entrar.
  - **O nome e o avatar (QL-12), segunda fatia:** prontos em 18/12/2026. O avatar é um de seis desenhos do app, vale no toque e aparece na barra do computador e no Perfil. Um desenho novo entra em `src/domain/conta/avatar.ts` e numa migration.
  - **Escolher o status ao adicionar (QL-03):** pronto em 18/12/2026. A seta ao lado do "Adicionar" e do selo, em todo lugar que adiciona, pelo mesmo `EscolherStatus`. Um concluído simples mostra o XP no aviso, e a comemoração abre por cima da Busca quando há mais alguma coisa. As decisões em `docs/backlog/QL-03.md`.
  - **O calendário da nova quest (QL-07):** pronto em 18/12/2026 (#194), com o número de dias como atalho.
  - **A data do status (QL-04):** pronta em 18/12/2026. "Mudar data" ao lado da linha, na ficha. São duas datas: `status_desde`, o registro, que só o banco grava e de onde sai tudo o que conta, e `data_do_status`, o dia que a pessoa disse, para a ficha, o card e o "Concluídos em". Uma tela nova que mostre a data usa `diaDoStatus`. As decisões em `docs/backlog/QL-04.md`.
  - **Com isso, os dez itens do documento estão feitos.**
- **As datas na tela** saem todas de `src/domain/datas.ts` (`diaNoFuso`, `dataDoDia` e `dataNoFuso`).
- **Pendências antigas:**
  - a tarefa Encontrar da revisão integrada, que fecha a rodada da Busca e do Backlog;
  - os três mutantes sobreviventes nas regras, em `nivel.ts`, `metas.ts` e `side-quests.ts`;
  - testar num celular de verdade a barra (S2-02), o menu de compartilhar, a ficha do concluído e o som da comemoração;
  - se o Supabase local não subir com "postgrest:v17.1: not found", apague `supabase/.temp/rest-version`: o `supabase link` da CLI v3.4 gravou ali uma versão que não existe como imagem. A v3.5 ainda grava (visto em 18/12/2026);
  - se o Supabase local disser que a porta 54322 não está disponível, o Windows reservou essas portas: reiniciar o computador costuma soltar. Sem reiniciar, copie `supabase/` para uma pasta temporária, troque `5432x` por `5532x` no `config.jsonc` e use `--workdir`, com `NEXT_PUBLIC_SUPABASE_URL` e `MAILPIT_URL` nas portas novas antes do build e dos testes.
