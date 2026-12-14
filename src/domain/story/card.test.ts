import { describe, expect, it } from "vitest";
import { estrelasDoCard } from "./card";

// "As estrelas da nota" em docs/features/ql-09-compartilhar.feature.
describe("estrelasDoCard", () => {
  it("estrelasDoCard_Nota9_QuatroEstrelasEMeia", () => {
    // Act
    const estrelas = estrelasDoCard(9);

    // Assert
    expect(estrelas).toEqual({ cheias: 4, meia: true, apagadas: 0 });
  });

  it.each([
    [null, null],
    [1, { cheias: 0, meia: true, apagadas: 4 }],
    [2, { cheias: 1, meia: false, apagadas: 4 }],
    [3, { cheias: 1, meia: true, apagadas: 3 }],
    [6, { cheias: 3, meia: false, apagadas: 2 }],
    [9, { cheias: 4, meia: true, apagadas: 0 }],
    [10, { cheias: 5, meia: false, apagadas: 0 }],
  ])("estrelasDoCard_Nota%s_AsCincoEstrelasOuNenhuma", (nota, esperadas) => {
    // Act
    const estrelas = estrelasDoCard(nota);

    // Assert
    expect(estrelas).toEqual(esperadas);
  });
});
