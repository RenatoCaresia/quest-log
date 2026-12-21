import { describe, expect, it } from "vitest";
import { cartaoParaGuardar, type Rascunho } from "./cartao";

// Regras em docs/features/ql-13-perfil.feature, "editar mostra a prévia, e só salvar muda o cartão".

describe("cartaoParaGuardar", () => {
  const rascunho: Rascunho = { nome: "Ana Lima", usuario: "analima", biografia: "Leio antes.", avatar: "estrela", fundo: "telhados", moldura: "quatro-cores" };

  it("cartaoParaGuardar_TudoCerto_DevolveOCartaoInteiroPronto", () => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, nome: " Ana Lima ", usuario: "AnaLima", biografia: "Leio\nantes. " });

    // Assert
    expect(resultado).toEqual({ cartao: { ...rascunho, nome: "Ana Lima", usuario: "analima", biografia: "Leio antes." } });
  });

  it("cartaoParaGuardar_OsTextosVazios_FicamSemNada", () => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, nome: " ", usuario: "", biografia: "", avatar: null });

    // Assert
    expect(resultado).toEqual({ cartao: { ...rascunho, nome: null, usuario: null, biografia: null, avatar: null } });
  });

  it.each([
    ["o nome longo", { nome: "a".repeat(41) }, { nome: "longo" }],
    ["o nome de usuário fora do formato", { usuario: "an" }, { usuario: "formato" }],
    ["o nome de usuário do app", { usuario: "admin" }, { usuario: "reservado" }],
    ["a biografia longa", { biografia: "a".repeat(121) }, { biografia: "longa" }],
    ["os três de uma vez", { nome: "a".repeat(41), usuario: "ana.lima", biografia: "a".repeat(121) }, { nome: "longo", usuario: "formato", biografia: "longa" }],
  ])("cartaoParaGuardar_Com%s_DizOQueImpede", (_caso, mudanca, problemas) => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, ...mudanca });

    // Assert
    expect(resultado).toEqual({ problemas });
  });
});
