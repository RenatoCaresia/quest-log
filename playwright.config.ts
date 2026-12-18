import { defineConfig, devices } from "@playwright/test";

// Testes de ponta a ponta (S1-03): o app de verdade, num navegador de verdade,
// conversando com o Supabase local. Rodam com `npm run test:e2e`.
const noCi = Boolean(process.env.CI);
// O app roda do build (`npm run start`) no CI e no `npm run e2e:local`, que já fez o build.
// Fora deles, usa o `npm run dev`, que compila cada página na primeira visita e é mais lento.
const doBuild = noCi || Boolean(process.env.E2E_BUILD);

// O app busca os números do progresso (QL-10) e a nota do público da ficha nas fontes falsas, e
// não no TMDB, no IGDB nem na Open Library: as chaves e o e-mail são de mentira, e as variáveis do
// ambiente ganham das do .env.local.
const FONTES_FALSAS = {
  TMDB_API_URL: "http://localhost:4010/tmdb",
  IGDB_API_URL: "http://localhost:4010/igdb/games",
  TWITCH_TOKEN_URL: "http://localhost:4010/twitch/token",
  OPEN_LIBRARY_URL: "http://localhost:4010/openlibrary",
  TMDB_READ_ACCESS_TOKEN: "token-das-fontes-falsas",
  TWITCH_CLIENT_ID: "id-das-fontes-falsas",
  TWITCH_CLIENT_SECRET: "segredo-das-fontes-falsas",
  OPEN_LIBRARY_CONTACT_EMAIL: "e2e@quest.log",
};

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: noCi,
  // Sem novas tentativas: um teste que às vezes falha é um problema a resolver, não a esconder.
  retries: 0,
  reporter: noCi ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    // localhost, e não 127.0.0.1: é o endereço que o Supabase local aceita na volta dos e-mails.
    baseURL: "http://localhost:3000",
    locale: "pt-BR",
    // Quando um teste falha, fica o rastro (passo a passo, com a página em cada momento) e o vídeo.
    trace: "retain-on-failure",
    video: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  // O computador roda tudo. O celular emulado (S2-02) roda só os testes com a tag @celular: os que
  // dependem do toque, do isMobile ou da largura dele (docs/testes.md, 18/12/2026). O Pixel 7 usa o
  // Chromium, o mesmo navegador do computador, então o CI não precisa instalar outro.
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", grep: /@celular/, use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      // O TMDB e a Open Library de mentira, com as respostas gravadas (e2e/apoio/fontes-falsas.mjs).
      command: "node e2e/apoio/fontes-falsas.mjs",
      url: "http://localhost:4010/saude",
      reuseExistingServer: true,
    },
    {
      // Com o build, sobe o `npm run start`; sem ele, usa o `npm run dev` se já estiver rodando.
      // Um `npm run dev` que já estava rodando não recebe estas variáveis: pare-o antes, para o
      // progresso buscar os números nas fontes falsas.
      command: doBuild ? "npm run start" : "npm run dev",
      url: "http://localhost:3000",
      reuseExistingServer: !doBuild,
      timeout: 120_000,
      env: FONTES_FALSAS,
    },
  ],
});
