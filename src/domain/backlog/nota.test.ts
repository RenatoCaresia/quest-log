import { describe, expect, it } from "vitest";
import { notaValida, textoDaNota } from "./nota";

describe("notaValida", () => {
  // Os valores-limite do Gherkin ("Valores-limite da nota"), guardada de 1 a 10, e o que não
  // é número inteiro (quem chamar a ação por fora pode mandar qualquer coisa).
  it.each([
    [0, false],
    [1, true],
    [2, true],
    [9, true],
    [10, true],
    [11, false],
    [-1, false],
    [2.5, false],
    [Number.NaN, false],
  ])("notaValida_Com%s_%s", (nota, esperado) => {
    // Arrange
    const gravada = nota;

    // Act
    const valida = notaValida(gravada);

    // Assert
    expect(valida).toBe(esperado);
  });
});

describe("textoDaNota", () => {
  it("textoDaNota_Com2_UmaEstrela", () => {
    // Arrange
    const nota = 2;

    // Act
    const texto = textoDaNota(nota);

    // Assert
    expect(texto).toBe("1 estrela");
  });

  it("textoDaNota_Com10_CincoEstrelas", () => {
    // Arrange
    const nota = 10;

    // Act
    const texto = textoDaNota(nota);

    // Assert
    expect(texto).toBe("5 estrelas");
  });

  it("textoDaNota_Com9_QuatroEstrelasEMeia", () => {
    // Arrange
    const nota = 9;

    // Act
    const texto = textoDaNota(nota);

    // Assert
    expect(texto).toBe("4 estrelas e meia");
  });

  it("textoDaNota_Com1_MeiaEstrela", () => {
    // Arrange: sem nenhuma inteira, não é "0 estrelas e meia"
    const nota = 1;

    // Act
    const texto = textoDaNota(nota);

    // Assert
    expect(texto).toBe("meia estrela");
  });
});
