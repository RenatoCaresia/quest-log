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
});
