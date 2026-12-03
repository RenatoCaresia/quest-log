import { describe, expect, it } from "vitest";
import { tituloOriginalParaJogos } from "./jogos";

describe("tituloOriginalParaJogos", () => {
  it("tituloOriginalParaJogos_DunaComFilmeDune_BuscaDune", () => {
    // Arrange: o caso real, "Duna" (2021) tem o título original "Dune"
    const termo = "duna";
    const titulosOriginais = ["Dune", "Dune: Part Two"];

    // Act
    const titulo = tituloOriginalParaJogos(termo, titulosOriginais);

    // Assert
    expect(titulo).toBe("Dune");
  });

  it("tituloOriginalParaJogos_TermoIgualAoTituloOriginal_SemPedidoAMais", () => {
    // Arrange: quem já digitou o nome original não precisa de outra busca
    const termo = "dune";
    const titulosOriginais = ["Dune"];

    // Act
    const titulo = tituloOriginalParaJogos(termo, titulosOriginais);

    // Assert
    expect(titulo).toBeNull();
  });
});
