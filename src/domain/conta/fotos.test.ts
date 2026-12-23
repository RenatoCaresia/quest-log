import { describe, expect, it } from "vitest";
import { avisoDaFoto, ehQuemVe, NOMES_DE_QUEM_VE, precisaEscolher, QUEM_VE } from "./fotos";

// docs/features/ql-13-perfil.feature, "As fotos que os outros veem" (23/12/2026).

describe("fotos", () => {
  it("QUEM_VE_AsOpcoes_DeMaisAbertaParaMaisFechada", () => {
    // Assert
    expect(QUEM_VE).toEqual(["todos", "amigos", "eu"]);
    expect(QUEM_VE.map((quem) => NOMES_DE_QUEM_VE[quem])).toEqual(["Todo mundo", "Só amigos", "Só eu"]);
  });

  it.each([
    ["todos", true],
    ["amigos", true],
    ["eu", true],
    ["internet", false],
    ["", false],
    [null, false],
    [["eu"], false],
  ])("ehQuemVe_%s_%s", (valor, esperado) => {
    // Act
    const resultado = ehQuemVe(valor);
    // Assert
    expect(resultado).toBe(esperado);
  });

  it.each([
    ["todos", "avatar", "Quem tem conta no Quest Log pode ver esta foto."],
    ["amigos", "avatar", "Seus amigos podem ver esta foto."],
    ["eu", "avatar", "Só você vê esta foto."],
    [null, "avatar", "Só você vê esta foto."],
    // O fundo só aparece no cartão, que é dos amigos.
    ["todos", "fundo", "Seus amigos podem ver esta foto."],
    ["amigos", "fundo", "Seus amigos podem ver esta foto."],
    ["eu", "fundo", "Só você vê esta foto."],
    [null, "fundo", "Só você vê esta foto."],
  ] as const)("avisoDaFoto_%s no %s_DizQuemVe", (quem, lugar, esperado) => {
    // Act
    const aviso = avisoDaFoto(quem, lugar);
    // Assert
    expect(aviso).toBe(esperado);
  });

  it.each([
    ["sem escolha e com foto", null, true, true],
    ["sem escolha e sem foto", null, false, false],
    ["já escolheu todo mundo", "todos", true, false],
    ["já escolheu só amigos", "amigos", true, false],
    ["já escolheu só eu", "eu", true, false],
  ] as const)("precisaEscolher_%s", (_caso, quem, temFoto, esperado) => {
    // Act
    const precisa = precisaEscolher(quem, temFoto);
    // Assert
    expect(precisa).toBe(esperado);
  });
});
