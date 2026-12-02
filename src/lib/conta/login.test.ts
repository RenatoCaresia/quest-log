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

  it("resultadoDoLogin_ErroInvalidCredentials_EmailOuSenhaIncorretos", () => {
    // Arrange: o Supabase não diz se errou o e-mail ou a senha, e a tela também não diz.
    const resposta: RespostaDoLogin = { error: { code: "invalid_credentials" } };

    // Act
    const resultado = resultadoDoLogin(resposta);

    // Assert
    expect(resultado).toBe("email-ou-senha-incorretos");
  });

  it("resultadoDoLogin_ErroEmailNotConfirmed_PedeParaConfirmar", () => {
    // Arrange
    const resposta: RespostaDoLogin = { error: { code: "email_not_confirmed" } };

    // Act
    const resultado = resultadoDoLogin(resposta);

    // Assert
    expect(resultado).toBe("email-nao-confirmado");
  });
});
