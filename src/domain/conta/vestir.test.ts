import { describe, expect, it } from "vitest";
import { fundoDaConta, molduraDaConta } from "./vestir";

// Regras em docs/features/ql-13-perfil.feature: o cartão de quem acabou de chegar e os itens livres.

describe("fundoDaConta", () => {
  it.each([
    ["sem escolha, a fita virgem", null, "fita"],
    ["a fita virgem", "fita", "fita"],
    ["os telhados", "telhados", "telhados"],
    ["um fundo que não existe", "locadora", "fita"],
    ["sem resposta do banco", undefined, "fita"],
  ])("fundoDaConta_%s", (_caso, valor, esperado) => {
    // Act
    const fundo = fundoDaConta(valor);

    // Assert
    expect(fundo).toBe(esperado);
  });
});

describe("molduraDaConta", () => {
  it.each([
    ["sem escolha, a simples", null, "simples"],
    ["a simples", "simples", "simples"],
    ["as quatro cores", "quatro-cores", "quatro-cores"],
    ["uma moldura que não existe", "ouro", "simples"],
    ["sem resposta do banco", undefined, "simples"],
  ])("molduraDaConta_%s", (_caso, valor, esperado) => {
    // Act
    const moldura = molduraDaConta(valor);

    // Assert
    expect(moldura).toBe(esperado);
  });
});
