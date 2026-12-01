# Sprint 1 · Conta

- **Período:** 02/12/2026 a 15/12/2026
- **Meta:** uma pessoa consegue criar conta, confirmar o e-mail, entrar e sair do Quest Log.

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
