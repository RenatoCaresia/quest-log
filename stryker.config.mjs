// Teste de mutação (docs/testes.md): o Stryker altera as regras de src/domain/ de propósito,
// trocando `>` por `>=`, `&&` por `||` ou apagando uma linha, e roda os testes para cada
// alteração. Um mutante que sobrevive é um comportamento que nenhum teste confere.
// Roda com `npm run test:mutacao`; o relatório fica em reports/mutation/index.html.

/** @type {import("@stryker-mutator/api/core").PartialStrykerOptions} */
const config = {
  testRunner: "vitest",
  mutate: ["src/domain/**/*.ts", "!src/domain/**/*.test.ts"],
  reporters: ["clear-text", "progress", "html"],
  htmlReporter: { fileName: "reports/mutation/index.html" },
  // Abaixo de 80% de mutantes mortos, o relatório fica vermelho. O comando ainda não falha
  // (break: null): o número serve para achar teste faltando, e não para barrar o CI.
  thresholds: { high: 90, low: 80, break: null },
  tempDirName: ".stryker-tmp",
};

export default config;
