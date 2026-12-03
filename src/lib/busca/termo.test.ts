import { describe, expect, it } from "vitest";
import { podeBuscar } from "./termo";

describe("podeBuscar", () => {
  it("podeBuscar_DuasLetras_Busca", () => {
    // Arrange
    const termo = "du";

    // Act
    const busca = podeBuscar(termo);

    // Assert
    expect(busca).toBe(true);
  });

  it("podeBuscar_UmaLetra_NaoBusca", () => {
    // Arrange: um abaixo do mínimo
    const termo = "d";

    // Act
    const busca = podeBuscar(termo);

    // Assert
    expect(busca).toBe(false);
  });

  it("podeBuscar_UmaLetraComEspacosEmVolta_NaoBusca", () => {
    // Arrange: os espaços não contam como letras
    const termo = " d ";

    // Act
    const busca = podeBuscar(termo);

    // Assert
    expect(busca).toBe(false);
  });
});
