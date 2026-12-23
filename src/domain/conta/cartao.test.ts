import { describe, expect, it } from "vitest";
import { cartaoParaGuardar, type Rascunho } from "./cartao";

// Regras em docs/features/ql-13-perfil.feature, "editar mostra a prévia, e só salvar muda o cartão".

describe("cartaoParaGuardar", () => {
  const rascunho: Rascunho = { nome: "Ana Lima", usuario: "analima", biografia: "Leio antes.", avatar: "estrela", fundo: "telhados", moldura: "quatro-cores", titulo: null, imagemDoAvatar: null, imagemDoFundo: null };

  it("cartaoParaGuardar_TudoCerto_DevolveOCartaoInteiroPronto", () => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, nome: " Ana Lima ", usuario: "AnaLima", biografia: "Leio\nantes. " });

    // Assert
    expect(resultado).toEqual({ cartao: { ...rascunho, nome: "Ana Lima", usuario: "analima", biografia: "Leio antes." } });
  });

  it("cartaoParaGuardar_ComUmTitulo_GuardaOTitulo", () => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, titulo: "rato-de-sebo" });

    // Assert
    expect(resultado.cartao?.titulo).toBe("rato-de-sebo");
  });

  it("cartaoParaGuardar_OsTextosVazios_FicamSemNada", () => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, nome: " ", usuario: "", biografia: "", avatar: null });

    // Assert
    expect(resultado).toEqual({ cartao: { ...rascunho, nome: null, usuario: null, biografia: null, avatar: null } });
  });

  const AVATAR = { caminho: "0b6a1f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b/avatar-3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f.jpg", x: 40, y: 30, zoom: 1.5 };
  const FUNDO = { caminho: "0b6a1f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b/fundo-3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f.jpg", x: 50, y: 60, zoom: 1 };

  it("cartaoParaGuardar_ComAsImagens_GuardaOCaminhoEOEnquadramento", () => {
    // Arrange
    const comImagens: Rascunho = { ...rascunho, avatar: "imagem", fundo: "imagem", imagemDoAvatar: AVATAR, imagemDoFundo: FUNDO };

    // Act
    const resultado = cartaoParaGuardar(comImagens);

    // Assert
    expect(resultado).toEqual({ cartao: comImagens });
  });

  it("cartaoParaGuardar_UmDesenhoComAImagemGuardada_AImagemContinuaEntreAsOpcoes", () => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, avatar: "claquete", imagemDoAvatar: AVATAR });

    // Assert
    expect(resultado.cartao).toMatchObject({ avatar: "claquete", imagemDoAvatar: AVATAR });
  });

  it.each([
    ["o avatar", { avatar: "imagem" }, { avatar: null }],
    ["o fundo", { fundo: "imagem" }, { fundo: "fita" }],
  ] as const)("cartaoParaGuardar_ImagemEmSemImagemGuardada_%s_VoltaAoComum", (_caso, mudanca, esperado) => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, ...mudanca });

    // Assert
    expect(resultado.cartao).toMatchObject(esperado);
  });

  it.each([
    ["além das bordas", { x: -10, y: 130, zoom: 5 }, { x: 0, y: 100, zoom: 3 }],
    ["abaixo do zoom menor", { x: 0, y: 100, zoom: 0.5 }, { x: 0, y: 100, zoom: 1 }],
    ["sem número", { x: Number.NaN, y: Number.NaN, zoom: Number.NaN }, { x: 50, y: 50, zoom: 1 }],
  ])("cartaoParaGuardar_EnquadramentoComValores %s_FicaDentroDosLimites", (_caso, enquadramento, esperado) => {
    // Act
    const resultado = cartaoParaGuardar({ ...rascunho, avatar: "imagem", imagemDoAvatar: { ...AVATAR, ...enquadramento } });

    // Assert
    expect(resultado.cartao?.imagemDoAvatar).toEqual({ caminho: AVATAR.caminho, ...esperado });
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
