import { describe, expect, it } from "vitest";
import type { Midia } from "./resultado";
import { detalheDaCapa, midiasPorExtenso, notaNaCapa } from "./tela";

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

describe("midiasPorExtenso", () => {
  it.each<[Midia[], string]>([
    [["jogo"], "jogos"],
    [["filme", "serie"], "filmes e séries"],
    [["filme", "serie", "livro"], "filmes, séries e livros"],
  ])("midiasPorExtenso_%j_Mostra '%s'", (midias, esperado) => {
    // Act
    const texto = midiasPorExtenso(midias);

    // Assert
    expect(texto).toBe(esperado);
  });
});
