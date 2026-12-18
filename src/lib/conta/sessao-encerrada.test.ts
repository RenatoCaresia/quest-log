import { describe, expect, it } from "vitest";
import { sessaoEncerrada } from "./sessao-encerrada";

// Regras em docs/features/ql-12-minha-conta.feature: "Os outros aparelhos saem" e "Excluir".

describe("sessaoEncerrada", () => {
  it.each([
    ["SessaoBoa", null, false],
    ["SenhaTrocadaEmOutroAparelho", { code: "session_not_found" }, true],
    ["OMesmoErroTraduzidoPelaBiblioteca", { name: "AuthSessionMissingError" }, true],
    ["ContaExcluida", { code: "user_not_found" }, true],
    ["SemRede", { name: "AuthRetryableFetchError" }, false],
    ["PedidosDemais", { code: "over_request_rate_limit" }, false],
  ])("sessaoEncerrada_%s", (_caso, error, esperado) => {
    // Act
    const acabou = sessaoEncerrada({ error });

    // Assert
    expect(acabou).toBe(esperado);
  });
});
