import { describe, expect, it } from "vitest";
import { resultadoDaSenhaNova, type RespostaDaSenhaNova } from "./senha-nova";

describe("resultadoDaSenhaNova", () => {
  it("resultadoDaSenhaNova_SemErro_Salva", () => {
    // Arrange
    const resposta: RespostaDaSenhaNova = { error: null };

    // Act
    const resultado = resultadoDaSenhaNova(resposta);

    // Assert
    expect(resultado).toBe("salva");
  });
});
