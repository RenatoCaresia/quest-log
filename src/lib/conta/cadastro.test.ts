import { describe, expect, it } from "vitest";
import { resultadoDoCadastro, type RespostaDoCadastro } from "./cadastro";

describe("resultadoDoCadastro", () => {
  it("resultadoDoCadastro_ContaNova_PedeParaConfirmarOEmail", () => {
    // Arrange: conta nova vem com uma identidade (o e-mail) e sem erro
    const resposta: RespostaDoCadastro = {
      data: { user: { identities: [{ provider: "email" }] } },
      error: null,
    };

    // Act
    const resultado = resultadoDoCadastro(resposta);

    // Assert
    expect(resultado).toBe("confirme-o-email");
  });
});
