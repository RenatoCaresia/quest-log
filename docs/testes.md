# Estratégia de testes

Combinada em 2026-11-26 e válida para todo o desenvolvimento do Quest Log.

## Ferramentas

| Ferramenta | Para quê | Por que ela |
| --- | --- | --- |
| Vitest | Testes de unidade e integração | Roda TypeScript direto, é rápido e tem a API do Jest, que o mercado conhece |
| Playwright | Testes de ponta a ponta | Usa navegadores reais e espera os elementos sozinho, o que reduz testes instáveis |
| @axe-core/playwright | Acessibilidade | Roda as regras do axe dentro dos fluxos de ponta a ponta |
| MSW (Mock Service Worker) | Simular as APIs externas | Intercepta as requisições no nível da rede, sem mudar o código do app |
| pgTAP | Testes do banco | Testa o RLS, as permissões e as regras das tabelas dentro do próprio Postgres, como o Supabase recomenda |
| Stryker | Teste de mutação nas regras de `src/domain/` | Altera o código de propósito para ver se os testes percebem |

## A pirâmide

| Nível | Quantidade | O que cobre |
| --- | --- | --- |
| Unidade | Muitos | Regras de `src/domain/`: XP, níveis, conquistas, quests, metas, transições de status, adaptadores das APIs |
| Integração | Alguns | O banco de verdade (Supabase local): o RLS bloqueando outro usuário, as permissões e as regras de cada tabela, em pgTAP |
| Ponta a ponta | Poucos (3 a 5) | Fluxos principais no navegador, com verificação de acessibilidade |

## TDD nas regras de negócio

Toda regra de gamificação e de domínio nasce de um teste:

1. **Red:** escreva UM teste para um comportamento que ainda não existe. Rode e confirme que ele falha pelo motivo certo (a asserção), e não por erro de compilação ou de ambiente.
2. **Green:** implemente o mínimo para o teste passar.
3. **Refactor:** melhore a estrutura, só com todos os testes verdes.

Um comportamento por vez. Nunca escreva todos os testes de uma vez. Cada fase vira um commit (`red:`, `green:`, `refactor:`).

As regras ficam em `src/domain/` como funções puras, sem importar nada do Next.js, do React nem do Supabase. É isso que permite testá-las isoladas.

### Nome e estrutura dos testes

Nome no formato `metodo_Cenario_ResultadoEsperado`, e corpo em Arrange / Act / Assert, com comentários:

```ts
import { describe, it, expect } from 'vitest'
import { calcularNivel } from './nivel'

describe('calcularNivel', () => {
  it('calcularNivel_Com1000Xp_RetornaNivel2', () => {
    // Arrange
    const xp = 1000

    // Act
    const nivel = calcularNivel(xp)

    // Assert
    expect(nivel).toBe(2)
  })
})
```

### Análise de valor-limite

Em todo limite numérico, teste o valor exato, um abaixo e um acima.

| Regra | Limite | Valores testados |
| --- | --- | --- |
| Subir para o nível 2 | 1.000 XP | 999, 1.000, 1.001 |
| Subir para o nível 3 | 3.000 XP | 2.999, 3.000, 3.001 |
| Subir para o nível 5 | 10.000 XP | 9.999, 10.000, 10.001 |
| Itens de uma quest | 1 a 10 | 0, 1, 2 e 9, 10, 11 |
| Prazo de uma quest | até 90 dias | 89, 90, 91 |
| Itens de uma meta | 1 a 100 | 0, 1, 2 e 99, 100, 101 |
| Quests ativas | no máximo 3 | 2, 3, 4 |
| Nota | 1 a 10 (meias estrelas) | 0, 1, 2 e 9, 10, 11 |
| Senha | 8 ou mais caracteres | 7, 8, 9 |
| Busca | 2 ou mais letras | 1, 2, 3 |

### Tabela de decisão das transições de status

Montada com o Renato em 2026-12-01 (S0-11). Cada célula diz se a transição é permitida (✓) ou proibida (✗), e cada uma das 20 vira um teste na QL-04. A explicação de cada regra está em [`regras-do-jogo.md`](regras-do-jogo.md#status-de-um-item).

| De \ Para | Quero | Em andamento | Pausado | Concluído | Abandonado |
| --- | --- | --- | --- | --- | --- |
| Quero | — | ✓ | ✗ | ✓ | ✓ |
| Em andamento | ✓ | — | ✓ | ✓ | ✓ |
| Pausado | ✓ | ✓ | — | ✓ | ✓ |
| Concluído | ✗ | ✓ (desmarcar) | ✗ | — | ✗ |
| Abandonado | ✓ | ✓ | ✗ | ✓ | — |

### Datas e tempo

Nenhuma regra usa a data real do sistema. Toda regra que depende de tempo (prazos de quest, metas anuais, conquistas por período) recebe um relógio como parâmetro:

```ts
export type Relogio = () => Date

export function questVenceu(prazo: Date, agora: Relogio): boolean {
  return agora() > prazo
}

// No teste, o relógio é fixo e o resultado é sempre o mesmo:
const relogioFixo: Relogio = () => new Date('2027-01-15T12:00:00-03:00')
```

## Critérios de aceite em Gherkin

Antes de implementar cada funcionalidade, escrevemos juntos os cenários em `docs/features/`. As regras de escrita estão em [`features/README.md`](features/README.md).

## APIs externas

- Os testes nunca chamam as APIs reais do TMDB, do IGDB nem da Open Library.
- Respostas reais de exemplo ficam gravadas em `tests/fixtures/<api>/`.
- O MSW devolve essas respostas nos testes.
- No ponta a ponta:
  - a busca é simulada no navegador, com `page.route`;
  - os números do progresso (QL-10), que o servidor busca, vêm de um TMDB e de uma Open Library de mentira (`e2e/apoio/fontes-falsas.mjs`), com as mesmas respostas gravadas. O `playwright.config.ts` sobe esse servidor e aponta o app para ele com `TMDB_API_URL` e `OPEN_LIBRARY_URL`. Um `npm run dev` que já estava rodando não recebe essas variáveis: pare-o antes de rodar o ponta a ponta.
  - as conquistas secretas (QL-06) são inventadas e ligadas no banco local por `ligarConquistas` (`e2e/apoio/banco.ts`), sempre com obras que só aquele teste conclui. Uma regra de data valeria para qualquer filme, e os outros testes a descobririam no meio.
- Para cada API, cobrimos os casos ruins:
  - campo faltando (sem capa, sem autor, sem número de páginas)
  - lista vazia
  - erro 500
  - tempo esgotado
- Chaves de API ficam em variáveis de ambiente, nunca no código.

## Ponta a ponta e acessibilidade

- Poucos testes, só para os fluxos principais: cadastrar, adicionar item, concluir item e ver o XP subir.
- As capas do TMDB, do IGDB e da Open Library são de mentira (`simularAsCapas`, em `e2e/apoio/conta.ts`): uma capa lenta prendia a troca de tela e derrubava o teste.
- Cada fluxo roda o axe e falha se encontrar problemas de contraste, capas sem texto alternativo ou elementos inacessíveis pelo teclado.

Como funciona (desde a S1-03):

- Os testes ficam em `e2e/` (`*.spec.ts`) e rodam com `npm run test:e2e`, contra o app de verdade e o **Supabase local**. O e-mail de confirmação é lido na API do **Mailpit**, a caixa de entrada falsa do Supabase local.
- O projeto `chromium` roda todos os testes. O `celular`, um Pixel 7 emulado, roda só os que têm a tag `@celular` (decidido em 18/12/2026): `test("…", { tag: "@celular" }, async …)`.
- Um teste leva a tag quando depende do toque, do `isMobile` ou do menu do aparelho, ou quando é o único que passa o axe ou mede aquela tela na largura do celular. Um teste que só precisa da largura usa `setViewportSize` e roda no `chromium`. Na dúvida, ele leva a tag.
- Cada teste cria a própria conta, com um e-mail que nunca se repete, então os testes não dependem uns dos outros nem de dados prontos.
- O axe confere as regras da WCAG 2.2, níveis A e AA (`e2e/acessibilidade.spec.ts`), e a falha mostra a regra, o impacto e o elemento.
- Sem novas tentativas automáticas: teste que às vezes falha é problema a corrigir, não a esconder.
- Quando um teste falha no CI, o relatório, o vídeo e o rastro (cada passo com a página daquele momento) ficam para baixar na execução, em **Artifacts**.
- No seu computador: `npm run e2e:local`, com o Docker ligado. Ele faz o mesmo que o CI: sobe o Supabase local se estiver parado, aplica as migrations que faltam (um Supabase recém-criado pode subir sem elas), roda o pgTAP, faz o build e roda o Playwright contra o `npm run start`. Para um arquivo só: `npm run e2e:local -- e2e/backlog-filtros.spec.ts --project=chromium`. A porta 3000 precisa estar livre: o `npm run dev` deixava a criação de conta instável, porque compila cada página na primeira visita.
- O `npm run test:e2e` continua existindo e usa o `npm run dev` se ele já estiver rodando: é mais rápido para escrever um teste, mas não serve para conferir se ele é estável.

### Ações que gravam no servidor

A tela do Quest Log é otimista: o status, a nota e o favorito mudam na hora, antes de o servidor gravar (`useOptimistic`). O teste enxerga a mudança e segue em frente, mas a gravação pode ainda estar a caminho.

**Regra:** toda ação que grava por uma Server Action e é seguida de um recarregar, de uma navegação ou de uma conferência do que ficou no banco espera a resposta do servidor, com `esperarGravar` (`e2e/apoio/backlog.ts`):

```ts
await esperarGravar(page, () => nota.getByRole("radio", { name: "4 estrelas e meia" }).check());
await page.reload();
```

Ele espera a resposta do `POST` com o cabeçalho `next-action`, que é como o Next.js chama uma Server Action. Sem isso, o recarregar pode trazer o que estava gravado antes, e o teste falha só de vez em quando: foi o que aconteceu na nota e no favorito da QL-04 (PR #98).

### Esperar antes de conferir

Quatro causas de teste instável, todas com a conferência feita cedo demais (as três primeiras medidas em 18/12/2026, repetindo cada teste; a última, achada em 21/12/2026 com o computador ocupado):

| O que se confere | Por que falhava de vez em quando | O que usar |
|---|---|---|
| **A posição ou o tamanho** de uma parte da tela | No meio de uma animação, a posição é um número quebrado, e um botão de 48 px que cruza os 512 px da tela mede 47,99997 | `medir` (`e2e/apoio/backlog.ts`), que espera tudo parar e mede no mesmo passo, no lugar do `boundingBox()` |
| **O axe**, depois de trocar de tela | O efeito de fita ainda esmaecia, e o axe acusava o contraste | `esperarOEfeitoDaFita`, antes do axe |
| **O foco**, num teste de componente, depois de um `findBy…` | O `findBy` responde quando o elemento aparece, e o foco só chega depois, num efeito do React | `await vi.waitFor(() => expect(elemento).toHaveFocus())` |
| **O botão de volta**, num teste de componente, depois de uma ação que falha | O aviso de erro aparece um instante antes de o botão sair de "Excluindo…" (a transição do React termina depois) | `await screen.findByRole("button", { name: … })` |

Uma tolerância na medida, um tempo maior ou uma nova tentativa só escondem o problema: a espera tem de ser pelo que falta acontecer.

## Testes do banco (pgTAP)

Desde a QL-03, cada tabela nasce com testes em SQL, em `supabase/tests/database/` (`*.test.sql`). Eles rodam dentro do Postgres do Supabase local, entrando como cada pessoa (o papel `authenticated` e o `sub` do token, que o `auth.uid()` lê), e conferem o que cada uma consegue ver, gravar e apagar.

- Cada arquivo abre uma transação e termina com `rollback`: nada fica no banco.
- Toda tabela nova testa, no mínimo: quem é dono vê e grava; outra pessoa não vê, não grava e não apaga; quem não entrou (o papel `anon`) não faz nada.
- Um `delete` barrado pelo RLS não dá erro, só não apaga: o teste confere que a linha continua lá.
- Uma consulta feita fora do RLS (depois do `reset role`, como superusuário) filtra pelo `usuario_id` da conta de teste. O banco local guarda as contas que os testes de ponta a ponta criam, e um "Duna" procurado só pelo `id_na_fonte` pode ser o de outra pessoa.
- No seu computador: Supabase local ligado (`npx supabase start`) e `npx supabase test db`, ou o `npm run e2e:local`, que roda os dois.
- Se um teste de permissão (`42501`) falha no seu computador e passa no CI, o container do Supabase local é anterior a algum ajuste do `supabase/config.jsonc`, como o `auto_expose_new_tables: false`, que só vale para um banco criado depois dele. A saída é recriar o banco local (`npx supabase stop --no-backup` e `npx supabase start`), o que apaga os dados locais.

## Integração contínua

- O GitHub Actions roda lint, tipos, testes e build a cada push e a cada Pull Request.
- Em paralelo, um segundo job sobe o Supabase local, roda os testes do banco (pgTAP) e depois os de ponta a ponta (Playwright e axe).
- A `main` é protegida: teste falhando bloqueia o merge (quality gate). As duas verificações obrigatórias da regra "Proteger main" são "Lint, tipos, testes e build" e "Testes de ponta a ponta (Playwright e axe)".
- O selo de status dos testes fica no topo do README.

## Teste de mutação

O Stryker roda nas regras de `src/domain/` com `npm run test:mutacao` (desde 07/12/2026). Ele cria "mutantes", pequenas alterações no código como trocar `>` por `>=`, apagar uma ordenação ou esvaziar uma mensagem, e roda os testes para cada um. Mutante que sobrevive aponta um comportamento que nenhum teste confere.

- O relatório fica em `reports/mutation/index.html`, com cada sobrevivente marcado no código.
- Roda no seu computador, e não no CI: leva uns 7 minutos. Os limites (90% e 80%) só colorem o relatório.
- **Quando rodar:** ao fechar uma história que mexe em `src/domain/` (na QL-05, as contas de XP e de nível) e antes de mexer numa regra antiga. Para um arquivo só: `npx stryker run --mutate src/domain/progressao/nivel.ts`.
- **Sobrevivente vira teste**, num commit `test:`, com um comentário dizendo o que o Stryker apontou. Um sobrevivente que não muda nada que alguém veja (um mutante equivalente) fica anotado no PR, e não vira teste.
- A primeira rodada deu 98% (197 mortos, 8 por tempo esgotado e 4 sobreviventes: a ordem dos anos de "Concluídos em" e a mensagem do XP negativo). Os 4 viraram testes.
- **Três equivalentes conhecidos** (conferidos em 21/12/2026), que continuam no relatório e não pedem teste:
  - em `nivel.ts`, `depois > antes` virar `>=`: os dois iguais já saíram na linha de cima;
  - em `metas.ts` e em `side-quests.ts`, tirar o `primeiraConclusao === null`: a data vazia vira `NaN`, que não cabe em período nenhum, e o item fica fora do mesmo jeito. A conferência fica pelo TypeScript.

## Bugs

Todo bug vira primeiro um teste que o reproduz, falhando. Só depois vem a correção. O teste fica na suíte para sempre, como regressão.
