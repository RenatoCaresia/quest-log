import { describe, expect, it } from "vitest";
import { fundoDaConta, molduraDaConta, tituloDaConta, tituloDoCartao, type Titulo } from "./vestir";

// Regras em docs/features/ql-13-perfil.feature: o cartão de quem acabou de chegar, os itens livres e os que se ganham.

describe("fundoDaConta", () => {
  it.each([
    ["sem escolha, a fita virgem", null, "fita"],
    ["a fita virgem", "fita", "fita"],
    ["os telhados", "telhados", "telhados"],
    ["um fundo que se ganha", "locadora", "locadora"],
    ["um avatar não é um fundo", "foguete", "fita"],
    ["um fundo que não existe", "castelo", "fita"],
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
    ["uma moldura que se ganha", "ouro", "ouro"],
    ["uma moldura que não existe", "prata", "simples"],
    ["sem resposta do banco", undefined, "simples"],
  ])("molduraDaConta_%s", (_caso, valor, esperado) => {
    // Act
    const moldura = molduraDaConta(valor);

    // Assert
    expect(moldura).toBe(esperado);
  });
});

describe("tituloDaConta", () => {
  it.each([
    ["sem escolha, nenhum: vale o do nível", null, null],
    ["um título que se ganha", "rato-de-sebo", "rato-de-sebo"],
    ["um que não existe", "Rainha", null],
  ])("tituloDaConta_%s", (_caso, valor, esperado) => {
    // Act
    const titulo = tituloDaConta(valor);

    // Assert
    expect(titulo).toBe(esperado);
  });
});

describe("tituloDoCartao", () => {
  it.each([
    ["sem escolha, o do nível 16", null, 16, "Veterano"],
    ["sem escolha, o do nível 1", null, 1, "Aprendiz"],
    ["com escolha, o escolhido", "rato-de-sebo", 16, "Rato de Sebo"],
    ["e ele não muda com o nível", "rato-de-sebo", 1, "Rato de Sebo"],
    ["um item de outra parte não é título, vale o do nível", "foguete" as Titulo, 16, "Veterano"],
  ] as const)("tituloDoCartao_%s", (_caso, titulo, nivel, esperado) => {
    // Act
    const texto = tituloDoCartao(titulo, nivel);

    // Assert
    expect(texto).toBe(esperado);
  });
});
