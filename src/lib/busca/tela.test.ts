import { describe, expect, it } from "vitest";
import { detalheDaCapa, notaNaCapa } from "./tela";

describe("notaNaCapa", () => {
  it.each([
    [4.3, "4,3"],
    [5, "5,0"],
    [0.5, "0,5"],
    [null, "sem nota"],
  ])("notaNaCapa_%s_Mostra %s", (nota, esperado) => {
    // Act
    const texto = notaNaCapa(nota);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("detalheDaCapa", () => {
  it.each([
    ["Frank Herbert", 1965, "Frank Herbert · 1965"],
    [null, 2024, "2024"],
    ["Team Cherry", null, "Team Cherry"],
    [null, null, ""],
  ])("detalheDaCapa_%s_%s_Mostra '%s'", (autoria, ano, esperado) => {
    // Act
    const detalhe = detalheDaCapa({ autoria, ano });

    // Assert
    expect(detalhe).toBe(esperado);
  });
});
