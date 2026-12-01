import { describe, expect, it } from "vitest";
import { senhaValida } from "./senha";

describe("senhaValida", () => {
  it("senhaValida_Com8Caracteres_RetornaTrue", () => {
    // Arrange
    const senha = "a".repeat(8);

    // Act
    const valida = senhaValida(senha);

    // Assert
    expect(valida).toBe(true);
  });

  it("senhaValida_Com7Caracteres_RetornaFalse", () => {
    // Arrange
    const senha = "a".repeat(7);

    // Act
    const valida = senhaValida(senha);

    // Assert
    expect(valida).toBe(false);
  });
});
