import { describe, expect, it } from "vitest";
import { inicialDaConta, nomeParaGuardar } from "./nome";

// Regras em docs/features/ql-12-minha-conta.feature, "o nome é opcional".

describe("nomeParaGuardar", () => {
  it.each([
    ["0 caracteres", "", { nome: null }],
    ["só espaços", "   ", { nome: null }],
    ["1 caractere", "A", { nome: "A" }],
    ["39 caracteres", "a".repeat(39), { nome: "a".repeat(39) }],
    ["40 caracteres", "a".repeat(40), { nome: "a".repeat(40) }],
    ["41 caracteres", "a".repeat(41), "longo"],
    ["40 com espaços nas pontas", `  ${"a".repeat(40)} `, { nome: "a".repeat(40) }],
    ["40 emojis, que contam um cada, como no banco", "🎬".repeat(40), { nome: "🎬".repeat(40) }],
    ["41 emojis", "🎬".repeat(41), "longo"],
  ])("nomeParaGuardar_%s", (_caso, texto, esperado) => {
    // Act
    const resultado = nomeParaGuardar(texto);

    // Assert
    expect(resultado).toEqual(esperado);
  });
});

describe("inicialDaConta", () => {
  it.each([
    ["com nome", "Bia", "ana@email.com", "B"],
    ["sem nome, a do e-mail", null, "ana@email.com", "A"],
    ["nome em minúsculas e com acento", "érica", "ana@email.com", "É"],
    ["nome que começa com emoji, inteiro", "🎬 Ana", "ana@email.com", "🎬"],
    ["sem nome nem e-mail", null, "", "?"],
  ])("inicialDaConta_%s", (_caso, nome, email, esperada) => {
    // Act
    const inicial = inicialDaConta({ nome, email });

    // Assert
    expect(inicial).toBe(esperada);
  });
});
