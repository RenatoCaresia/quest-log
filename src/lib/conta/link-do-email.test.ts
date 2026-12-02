import { describe, expect, it } from "vitest";
import { comoAbrirASessao } from "./link-do-email";

describe("comoAbrirASessao", () => {
  it("comoAbrirASessao_ComTokenHashETipo_UsaOToken", () => {
    // Arrange: o link dos nossos modelos de e-mail (supabase/templates)
    const parametros = new URLSearchParams("token_hash=abc123&type=email");

    // Act
    const como = comoAbrirASessao(parametros);

    // Assert
    expect(como).toEqual({ metodo: "token", tokenHash: "abc123", tipo: "email" });
  });

  it("comoAbrirASessao_ComCode_UsaOCodigo", () => {
    // Arrange: o link do e-mail padrão do Supabase passa pelo servidor dele
    // e volta para o app com ?code=, que só vale no navegador que pediu o e-mail.
    const parametros = new URLSearchParams("code=xyz789");

    // Act
    const como = comoAbrirASessao(parametros);

    // Assert
    expect(como).toEqual({ metodo: "codigo", codigo: "xyz789" });
  });

  it.each([
    ["sem nada", ""],
    ["token sem tipo", "token_hash=abc123"],
  ])("comoAbrirASessao_LinkIncompleto_%s_DevolveNull", (_caso, consulta) => {
    // Arrange: link quebrado ou aberto à mão; a rota manda para /entrar?link=invalido.
    const parametros = new URLSearchParams(consulta);

    // Act
    const como = comoAbrirASessao(parametros);

    // Assert
    expect(como).toBeNull();
  });
});
