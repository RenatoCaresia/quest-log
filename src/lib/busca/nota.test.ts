import { describe, expect, it } from "vitest";
import { notaEmEstrelas } from "./nota";

describe("notaEmEstrelas", () => {
  it("notaEmEstrelas_TmdbOitoESeis_QuatroETres", () => {
    // Arrange: o TMDB vai de 0 a 10
    const nota = 8.6;

    // Act
    const estrelas = notaEmEstrelas(nota, 10);

    // Assert
    expect(estrelas).toBe(4.3);
  });
});
