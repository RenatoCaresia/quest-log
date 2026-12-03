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
});
