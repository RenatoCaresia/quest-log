import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Sem estes arquivos, o Next mostra a tela dele: branca e em inglês (visto na revisão de 24/12/2026).
describe("as telas de erro", () => {
  it.each(["not-found.tsx", "error.tsx", "(app)/not-found.tsx", "(app)/error.tsx"])("telasDeErro_%s_SaoDoApp", (arquivo) => {
    // Assert
    expect(existsSync(`src/app/${arquivo}`)).toBe(true);
  });
});
