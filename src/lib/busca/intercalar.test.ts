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

  it("intercalar_FontesDeTamanhosDiferentes_AsMaioresContinuamNoFim", () => {
    // Arrange: uma fonte com menos resultados não pode cortar as outras
    const filmes = ["filme 1"];
    const jogos = ["jogo 1", "jogo 2", "jogo 3"];
    const livros = ["livro 1", "livro 2"];

    // Act
    const juntos = intercalar([filmes, jogos, livros]);

    // Assert
    expect(juntos).toEqual(["filme 1", "jogo 1", "livro 1", "jogo 2", "livro 2", "jogo 3"]);
  });

  // Limites: nenhuma fonte, fontes vazias (uma fora do ar) e uma fonte só.
  it.each([
    [[], []],
    [[[], []], []],
    [[["livro 1"], []], ["livro 1"]],
    [[[], ["jogo 1", "jogo 2"]], ["jogo 1", "jogo 2"]],
  ])("intercalar_%j_%j", (listas, esperado) => {
    // Act
    const juntos = intercalar(listas);

    // Assert
    expect(juntos).toEqual(esperado);
  });
});
