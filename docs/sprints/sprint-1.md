# Sprint 1 · Conta

- **Período:** planejada de 02/12/2026 a 15/12/2026; encerrada em 02/12/2026, com a meta batida
- **Meta:** uma pessoa consegue criar conta, confirmar o e-mail, entrar e sair do Quest Log.
- **Resultado:** meta batida, 5 de 5 itens prontos (issues #25 e #44 a #47).

## Itens

| Issue | Item |
| --- | --- |
| #25 | QL-01 · Criar conta e entrar |
| #44 | S1-01 · Componentes base: botão e campo de formulário |
| #45 | S1-02 · Barra do app e páginas só para quem está logado |
| #46 | S1-03 · Testes ponta a ponta com Playwright e axe no CI |
| #47 | S1-04 · Escrever a história QL-10: progresso dentro do item |

O primeiro acesso (escolher 3 itens) depende da busca e fica para a Sprint 2, como previsto na QL-01.

## Ordem de trabalho

1. Critérios da QL-01 em Gherkin, escritos com o Renato (`docs/features/ql-01-conta.feature`).
2. Componentes base (S1-01), com testes de componente.
3. Cadastro, confirmação de e-mail, entrada e saída (QL-01), com TDD nas regras e testes de integração no Supabase local.
4. Barra do app e páginas protegidas (S1-02).
5. Teste ponta a ponta do fluxo inteiro, com axe (S1-03).
6. História QL-10 (S1-04), quando sobrar um tempo entre os itens.

## Ações da retrospectiva da Sprint 0

1. Rotina fixa depois de cada merge: `git switch main`, `git pull`, `git branch -d <branch>`.
2. Antes de mandar um print, conferir se há chave ou senha na tela.
3. Nas integrações novas (Supabase Auth, e-mail), um passo de cada vez, com um print de conferência a cada tela.

## Revisão

### O que foi entregue

- Criar conta com confirmação de e-mail, entrar, sair, "esqueci a senha" e senha nova (QL-01), com mensagens em português, erro genérico no login e proteção contra redirecionamento para outros sites.
- Componentes `Botao` e `Campo`, acessíveis, com testes de componente (S1-01).
- Barra do app com navegação e o chip do perfil com o nível, e as páginas do app abrindo só para quem está logado (S1-02).
- Testes de ponta a ponta com Playwright e axe rodando a cada pull request, como verificação obrigatória para o merge (S1-03).
- A história QL-10, com as decisões do Renato (S1-04).
- Supabase de staging e de produção configurados (endereços de retorno, senha mínima e confirmação de e-mail), e as variáveis da Vercel corrigidas.
- Fora do plano: a revisão dos wireframes (PR #51), as ideias dos amigos (#54 a #56) e o épico social (#60, com as ideias #61 a #67).

### Números

- 68 testes de unidade e de componente, em 9 arquivos.
- 7 testes de ponta a ponta, incluindo o axe em 5 telas.
- O CI roda os dois conjuntos a cada push e a cada pull request.

### O que ficou para depois

- **Primeiro acesso com 3 itens:** vai para a Sprint 2, no item S2-01 (#68).
- **Modelos de e-mail em português no staging e na produção:** o Supabase só deixa editar os modelos com um SMTP próprio, que fica para antes do lançamento.

## Retrospectiva

### O que funcionou

- Os testes de ponta a ponta acharam dois problemas reais na primeira execução: o nome do link do perfil não continha o texto visível (WCAG 2.5.3), e a tela de entrar perdia o `?proximo=` quando o envio era muito rápido.
- O registro de erros no servidor achou em minutos por que o login falhava na prévia: a URL do Supabase na Vercel era a do painel, não a da API.
- O TDD nas regras da conta (cadastro, login, senha nova, rotas) deixou mudar as telas várias vezes sem medo.
- As conferências na Vercel, no GitHub e no Supabase foram feitas pelo navegador do app do Claude, sem o Renato precisar ir de tela em tela.

### O que travou

- **Na visão do Renato:** nada travou de verdade.
- Pontos de atenção que apareceram no caminho:
  - O Supabase hospedado só deixa editar os modelos de e-mail com um SMTP próprio. As rotas passaram a aceitar também o link do e-mail padrão.
  - O build quebrou ao pré-renderizar o chip do perfil, porque a configuração era lida antes dos cookies.
  - A chave secreta da Twitch apareceu num print do `.env.local` (foi regenerada), mesmo com a ação 2 da Sprint 0.
  - No Git: um push na `main` desatualizada e um `branch -d` de uma branch que só existia no GitHub.

### O que o Renato mais gostou

Discutir as ideias dos amigos, que viraram as issues #54 a #56 e o épico social (#60).

### Ações para a Sprint 2

1. **Sprints de 1 semana.** A Sprint 1, planejada para 2 semanas, ficou pronta no primeiro dia. Ciclos curtos dão revisões mais frequentes.
2. **Não abrir o `.env.local` na tela.** Para conferir as chaves das APIs da busca, usar um comando que mostra só o nome de cada variável e se ela está preenchida, nunca o valor.
3. **O bug da prévia vira teste.** Com TDD, a configuração do Supabase passa a recusar uma URL que não seja da API, com uma mensagem clara no build, em vez do erro "Unexpected end of JSON input".
4. **Ideias continuam bem-vindas.** Ideia nova vira issue com o label `ideia`, e o planejamento de cada sprint reserva um tempo para elas.
5. Continua valendo a rotina depois de cada merge: `git switch main`, `git pull` e, só para branches que existem no computador, `git branch -d <branch>`.
