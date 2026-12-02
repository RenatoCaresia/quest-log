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

  it("resultadoDoCadastro_EmailDeContaConfirmada_AvisaQueJaTemConta", () => {
    // Arrange: com a confirmação de e-mail ligada, o Supabase não dá erro para
    // e-mail repetido. Ele devolve um usuário falso, sem nenhuma identidade.
    const resposta: RespostaDoCadastro = {
      data: { user: { identities: [] } },
      error: null,
    };

    // Act
    const resultado = resultadoDoCadastro(resposta);

    // Assert
    expect(resultado).toBe("email-ja-tem-conta");
  });

  it("resultadoDoCadastro_ErroUserAlreadyExists_AvisaQueJaTemConta", () => {
    // Arrange: com a confirmação de e-mail desligada, o Supabase devolve este erro.
    // Hoje ela está ligada nos três ambientes; o teste protege se alguém desligar.
    const resposta: RespostaDoCadastro = {
      data: { user: null },
      error: { code: "user_already_exists" },
    };

    // Act
    const resultado = resultadoDoCadastro(resposta);

    // Assert
    expect(resultado).toBe("email-ja-tem-conta");
  });

  it("resultadoDoCadastro_OutroErro_DevolveErro", () => {
    // Arrange: por exemplo, e-mails demais enviados para o mesmo endereço
    const resposta: RespostaDoCadastro = {
      data: { user: null },
      error: { code: "over_email_send_rate_limit" },
    };

    // Act
    const resultado = resultadoDoCadastro(resposta);

    // Assert
    expect(resultado).toBe("erro");
  });
});
