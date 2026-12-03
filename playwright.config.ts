import { defineConfig, devices } from "@playwright/test";

// Testes de ponta a ponta (S1-03): o app de verdade, num navegador de verdade,
// conversando com o Supabase local. Rodam com `npm run test:e2e`.
const noCi = Boolean(process.env.CI);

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
  // Cada teste roda duas vezes: no computador e num celular emulado (S2-02). O Pixel 7 usa o
  // Chromium, o mesmo navegador do computador, então o CI não precisa instalar outro.
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "celular", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    // No CI, o build já foi feito antes; no seu computador, usa o `npm run dev` se ele já estiver rodando.
    command: noCi ? "npm run start" : "npm run dev",
    url: "http://localhost:3000",
    reuseExistingServer: !noCi,
    timeout: 120_000,
  },
});
