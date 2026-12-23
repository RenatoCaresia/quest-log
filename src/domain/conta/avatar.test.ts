import { describe, expect, it } from "vitest";
import { ehAvatar } from "./avatar";

// Regras em docs/features/ql-12-minha-conta.feature, "o avatar é um desenho do app, e não uma foto".

describe("ehAvatar", () => {
  it.each([
    ["um desenho", "claquete", true],
    ["o último", "estrela", true],
    ["um que se ganha", "foguete", true],
    ["um fundo", "locadora", false],
    ["outro texto", "https://site.com/foto.png", false],
    ["vazio", "", false],
    ["null", null, false],
  ])("ehAvatar_%s", (_caso, valor, esperado) => {
    // Act
    const resultado = ehAvatar(valor);

    // Assert
    expect(resultado).toBe(esperado);
  });
});
