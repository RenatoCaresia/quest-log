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

  it("resultadoDaSenhaNova_ErroSamePassword_PedeUmaSenhaDiferente", () => {
    // Arrange: o Supabase recusa trocar a senha pela mesma que já estava.
    const resposta: RespostaDaSenhaNova = { error: { code: "same_password" } };

    // Act
    const resultado = resultadoDaSenhaNova(resposta);

    // Assert
    expect(resultado).toBe("igual-a-atual");
  });
});
