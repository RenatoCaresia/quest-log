import { describe, expect, it, vi } from "vitest";
import { fusoValido, responderFuso } from "./fuso";

// O fuso guardado na conta (QL-06, docs/regras-do-jogo.md, Conquistas).

describe("fusoValido", () => {
  it.each<[string, boolean, unknown]>([
    ["SaoPaulo", true, "America/Sao_Paulo"],
    ["UTC", true, "UTC"],
    ["Inventado", false, "America/Atlantida"],
    ["Vazio", false, ""],
    ["Com65Letras", false, "a".repeat(65)],
    ["Numero", false, -3],
    ["Nulo", false, null],
  ])("fusoValido_%s_%s", (_caso, esperado, fuso) => {
    // Act
    const resultado = fusoValido(fuso);

    // Assert
    expect(resultado).toBe(esperado);
  });
});

describe("responderFuso", () => {
  it("responderFuso_SemLogin_401ENaoGrava", async () => {
    // Arrange
    const gravar = vi.fn(async () => true);

    // Act
    const resposta = await responderFuso({ logado: false, corpo: { fuso: "UTC" }, gravar });

    // Assert
    expect(resposta.status).toBe(401);
    expect(gravar).not.toHaveBeenCalled();
  });

  it.each<[string, unknown]>([
    ["SemCorpo", null],
    ["SemFuso", {}],
    ["FusoInventado", { fuso: "Europa/Atlantida" }],
  ])("responderFuso_%s_400ENaoGrava", async (_caso, corpo) => {
    // Arrange
    const gravar = vi.fn(async () => true);

    // Act
    const resposta = await responderFuso({ logado: true, corpo, gravar });

    // Assert
    expect(resposta).toEqual({ status: 400, corpo: { erro: "Esse fuso não existe." } });
    expect(gravar).not.toHaveBeenCalled();
  });

  it("responderFuso_FusoQueExiste_GravaE200", async () => {
    // Arrange
    const gravar = vi.fn(async () => true);

    // Act
    const resposta = await responderFuso({ logado: true, corpo: { fuso: "America/Recife" }, gravar });

    // Assert
    expect(gravar).toHaveBeenCalledWith("America/Recife");
    expect(resposta).toEqual({ status: 200, corpo: { fuso: "America/Recife" } });
  });

  it("responderFuso_BancoRecusou_500", async () => {
    // Act
    const resposta = await responderFuso({ logado: true, corpo: { fuso: "UTC" }, gravar: async () => false });

    // Assert
    expect(resposta.status).toBe(500);
  });
});
