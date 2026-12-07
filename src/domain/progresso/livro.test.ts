import { describe, expect, it } from "vitest";
import { paginaValida } from "./livro";

// Critérios em docs/features/ql-10-progresso.feature ("a página do livro vai de 1 ao total").
describe("paginaValida", () => {
  it.each([
    // Os valores-limite do Gherkin, num livro de 352 páginas
    [0, 352, false],
    [1, 352, true],
    [351, 352, true],
    [352, 352, true],
    [353, 352, false],
    // Sem o total, a página vai até 10.000
    [0, null, false],
    [1, null, true],
    [10_000, null, true],
    [10_001, null, false],
    // Página quebrada ou negativa não existe
    [120.5, 352, false],
    [-1, 352, false],
  ])("paginaValida_Pagina%iDe%s_%s", (pagina, total, esperado) => {
    // Act
    const valida = paginaValida(pagina, total);

    // Assert
    expect(valida).toBe(esperado);
  });
});
