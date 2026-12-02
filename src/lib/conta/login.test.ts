import { describe, expect, it } from "vitest";
import { resultadoDoLogin, type RespostaDoLogin } from "./login";

describe("resultadoDoLogin", () => {
  it("resultadoDoLogin_SemErro_Entrou", () => {
    // Arrange
    const resposta: RespostaDoLogin = { error: null };

    // Act
    const resultado = resultadoDoLogin(resposta);

    // Assert
    expect(resultado).toBe("entrou");
  });
});
