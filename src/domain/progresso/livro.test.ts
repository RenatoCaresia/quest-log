import { describe, expect, it } from "vitest";
import { paginaValida, totalValido } from "./livro";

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

// Critérios em docs/features/ql-10-progresso.feature ("o total de páginas vem da Open Library").
describe("totalValido", () => {
  it.each([
    // Os valores-limite do Gherkin, com a pessoa na página 120
    [119, 120, false],
    [120, 120, true],
    [121, 120, true],
    [10_000, 120, true],
    [10_001, 120, false],
    // Antes de registrar a página
    [0, null, false],
    [1, null, true],
    [10_000, null, true],
    [10_001, null, false],
    [352.5, null, false],
  ])("totalValido_Total%iNaPagina%s_%s", (total, pagina, esperado) => {
    // Act
    const valido = totalValido(total, pagina);

    // Assert
    expect(valido).toBe(esperado);
  });
});
