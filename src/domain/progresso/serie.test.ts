import { describe, expect, it } from "vitest";
import { episodioValido } from "./serie";

// Uma série com 2 temporadas, de 10 e 8 episódios, como no Gherkin.
const SERIE = [10, 8];

// Critérios em docs/features/ql-10-progresso.feature ("Valores-limite do episódio").
describe("episodioValido", () => {
  it.each([
    [0, 1, false],
    [1, 0, false],
    [1, 1, true],
    [1, 10, true],
    [1, 11, false],
    [2, 7, true],
    [2, 8, true],
    [2, 9, false],
    [3, 1, false],
    // Número quebrado ou negativo não existe
    [1.5, 1, false],
    [1, 2.5, false],
    [-1, 1, false],
  ])("episodioValido_T%sE%s_%s", (temporada, episodio, esperado) => {
    // Act
    const valido = episodioValido({ temporada, episodio }, SERIE);

    // Assert
    expect(valido).toBe(esperado);
  });
});
