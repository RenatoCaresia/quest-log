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

  it("notaEmEstrelas_TmdbDez_CincoEstrelas", () => {
    // Arrange: o topo da escala
    const nota = 10;

    // Act
    const estrelas = notaEmEstrelas(nota, 10);

    // Assert
    expect(estrelas).toBe(5);
  });

  it("notaEmEstrelas_SemNota_Nulo", () => {
    // Arrange: ninguém deu nota, e a capa mostra "sem nota"
    const nota = null;

    // Act
    const estrelas = notaEmEstrelas(nota, 10);

    // Assert
    expect(estrelas).toBeNull();
  });
});
