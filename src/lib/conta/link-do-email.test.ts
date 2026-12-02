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
});
