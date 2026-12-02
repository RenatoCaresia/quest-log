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

  it("resultadoDaSenhaNova_SemSessao_DevolveErro", () => {
    // Arrange: o link venceu, ou a pessoa abriu /senha-nova sem passar pelo e-mail.
    const resposta: RespostaDaSenhaNova = { error: { code: "session_not_found" } };

    // Act
    const resultado = resultadoDaSenhaNova(resposta);

    // Assert
    expect(resultado).toBe("erro");
  });
});
