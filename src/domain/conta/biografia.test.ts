import { describe, expect, it } from "vitest";
import { biografiaDigitada, biografiaParaGuardar } from "./biografia";

// Regras em docs/features/ql-13-perfil.feature, "a biografia é curta".

describe("biografiaDigitada", () => {
  it.each([
    ["vazia", "", "", 120],
    ["76 caracteres", "a".repeat(76), "a".repeat(76), 44],
    ["119 caracteres", "a".repeat(119), "a".repeat(119), 1],
    ["120 caracteres", "a".repeat(120), "a".repeat(120), 0],
    ["121 caracteres: para em 120", "a".repeat(121), "a".repeat(120), 0],
    ["121 emojis: para em 120, sem cortar um no meio", "🎬".repeat(121), "🎬".repeat(120), 0],
    ["quebras de linha viram um espaço", "Leio antes.\r\nVejo depois.\nJogo sempre.", "Leio antes. Vejo depois. Jogo sempre.", 83],
  ])("biografiaDigitada_%s", (_caso, texto, esperado, sobram) => {
    // Act
    const resultado = biografiaDigitada(texto);

    // Assert
    expect(resultado).toEqual({ texto: esperado, sobram });
  });
});

describe("biografiaParaGuardar", () => {
  it.each([
    ["0 caracteres", "", { biografia: null }],
    ["só espaços", "   ", { biografia: null }],
    ["1 caractere", "a", { biografia: "a" }],
    ["119 caracteres", "a".repeat(119), { biografia: "a".repeat(119) }],
    ["120 caracteres", "a".repeat(120), { biografia: "a".repeat(120) }],
    ["120 com espaços nas pontas", ` ${"a".repeat(120)}  `, { biografia: "a".repeat(120) }],
    ["121 caracteres", "a".repeat(121), "longa"],
    ["120 emojis, que contam um cada, como no banco", "🎬".repeat(120), { biografia: "🎬".repeat(120) }],
    ["quebra de linha vira um espaço", "Leio antes.\nVejo depois.", { biografia: "Leio antes. Vejo depois." }],
  ])("biografiaParaGuardar_%s", (_caso, texto, esperado) => {
    // Act
    const resultado = biografiaParaGuardar(texto);

    // Assert
    expect(resultado).toEqual(esperado);
  });
});
