import { describe, expect, it } from "vitest";
import { notaValida } from "./nota";

describe("notaValida", () => {
  // Os valores-limite do Gherkin ("Valores-limite da nota"), guardada de 1 a 10, e o que não
  // é número inteiro (quem chamar a ação por fora pode mandar qualquer coisa).
  it.each([
    [0, false],
    [1, true],
    [2, true],
    [9, true],
    [10, true],
    [11, false],
    [-1, false],
    [2.5, false],
    [Number.NaN, false],
  ])("notaValida_Com%s_%s", (nota, esperado) => {
    // Arrange
    const gravada = nota;

    // Act
    const valida = notaValida(gravada);

    // Assert
    expect(valida).toBe(esperado);
  });
});
