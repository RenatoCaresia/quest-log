<p align="center"><img src="public/logo.svg" alt="" width="420"></p>

# Quest Log

[![CI](https://github.com/RenatoCaresia/quest-log/actions/workflows/ci.yml/badge.svg)](https://github.com/RenatoCaresia/quest-log/actions/workflows/ci.yml)

O Quest Log junta num lugar só tudo o que você quer ver, jogar e ler. Cada título concluído vale XP, você sobe de nível, desbloqueia conquistas e cria side quests e metas para finalmente terminar o que começou.

**Status:** em desenvolvimento, Sprint 2 (busca e backlog), de 03/12 a 09/12/2026. A conta (criar, confirmar o e-mail, entrar e sair) já está no ar.

**No ar:** [quest-log-coral.vercel.app](https://quest-log-coral.vercel.app). Cada merge na `main` publica uma versão nova, e cada pull request ganha uma prévia própria.

## O problema

Quem consome muita mídia tem listas espalhadas: a watchlist do streaming, a lista de desejos da Steam, a pilha de livros, anotações no celular ou só a memória. Nas entrevistas de descoberta, duas de três pessoas guardavam a lista só na cabeça e esqueciam o que queriam ver ou jogar. Quem já era organizado usava três apps diferentes.

## O que o MVP entrega

| Código | História |
| --- | --- |
| QL-01 | Criar conta e entrar, com 3 itens pedidos no primeiro acesso |
| QL-02 | Buscar filmes, séries, jogos e livros num campo só |
| QL-03 | Adicionar ao backlog sem duplicar |
| QL-04 | Gerenciar o backlog: status, filtros, favoritos e nota de meia em meia estrela |
| QL-05 | Ganhar XP e subir de nível |
| QL-06 | Desbloquear conquistas |
| QL-07 | Criar side quests e metas anuais |
| QL-08 | Tela inicial pessoal e perfil com estatísticas e páginas lidas |
| QL-09 | Compartilhar a conclusão nos stories do Instagram |
| QL-10 | Registrar a página do livro e o episódio da série |
| QL-11 | Ver o que está em alta na busca |
| QL-12 | Corrigir, baixar e apagar os dados da minha conta |
| QL-13 | Ver o meu perfil completo, com o cartão, os favoritos e a trajetória |

## Stack

| Camada | Escolha |
| --- | --- |
| App (front e back) | Next.js (App Router) e TypeScript |
| Interface | Tailwind CSS |
| Banco e login | Supabase (Postgres, Auth e Row Level Security) |
| Testes | Vitest, Playwright, axe e MSW; Stryker para mutação |
| CI/CD | GitHub Actions e Vercel |
| Monitoramento | Sentry |
| Runtime | Node.js 26 (LTS) |

O porquê de cada escolha está no [ADR-001](docs/adr/001-stack.md).

## Qualidade

As regras de negócio nascem de testes (TDD: red, green, refactor), e o histórico de commits mostra cada ciclo. Toda funcionalidade começa com critérios de aceite em Gherkin, em [`docs/features`](docs/features). Teste falhando bloqueia o merge na `main`. A estratégia completa está em [`docs/testes.md`](docs/testes.md).

## Rodando localmente

Pré-requisitos: Node.js 26 e npm.

```bash
git clone https://github.com/RenatoCaresia/quest-log.git
cd quest-log
cp .env.example .env.local   # preencha as chaves
npm install
npm run dev
```

| Script | O que faz |
| --- | --- |
| `npm run dev` | Sobe o app em modo de desenvolvimento |
| `npm run lint` | Checa o estilo e erros comuns do código |
| `npm run typecheck` | Checa os tipos do TypeScript |
| `npm test` | Roda os testes de unidade e integração |
| `npm run test:e2e` | Roda os testes de ponta a ponta no navegador, com verificação de acessibilidade (precisa do Supabase local ligado) |
| `npm run build` | Gera o build de produção |
| `npm run apis:testar` | Confere se as chaves do `.env.local` funcionam no TMDB, no IGDB e na Open Library (chama as APIs reais; não faz parte da suíte de testes) |

## Documentação

- [Como contribuir e fluxo de trabalho](CONTRIBUTING.md)
- [Estratégia de testes](docs/testes.md)
- [Regras do jogo (XP, níveis, conquistas, quests)](docs/regras-do-jogo.md)
- [Identidade visual (logo, cores, tipografia, elementos de jogo)](docs/identidade-visual.md)
- [Wireframes das 8 telas do MVP](docs/wireframes.md)
- [Decisões de arquitetura (ADRs)](docs/adr)
- [Critérios de aceite em Gherkin](docs/features)
- [Spikes (investigações curtas que terminam numa decisão)](docs/spikes)
- [Sprints: o que foi entregue e as retrospectivas](docs/sprints)

## Créditos dos dados

This product uses the TMDB API but is not endorsed or certified by TMDB.

Dados de jogos fornecidos pelo [IGDB](https://www.igdb.com). Dados de livros fornecidos pela [Open Library](https://openlibrary.org).

## Licença

[MIT](LICENSE) © 2026 Renato Augusto Nunes Caresia
