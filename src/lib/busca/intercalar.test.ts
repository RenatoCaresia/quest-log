import { describe, expect, it } from "vitest";
import { intercalar } from "./intercalar";

describe("intercalar", () => {
  it("intercalar_DuasFontesDoMesmoTamanho_UmDeCadaVez", () => {
    // Arrange
    const filmes = ["filme 1", "filme 2"];
    const livros = ["livro 1", "livro 2"];

    // Act
    const juntos = intercalar([filmes, livros]);

    // Assert
    expect(juntos).toEqual(["filme 1", "livro 1", "filme 2", "livro 2"]);
  });
});
