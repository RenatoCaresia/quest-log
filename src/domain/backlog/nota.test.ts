import { describe, expect, it } from "vitest";
import { estrelasDaNota, notaValida, textoDaNota } from "./nota";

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
  // A escala inteira, de meia em meia estrela (o Gherkin usa 1, 2, 9 e 10).
  it.each([
    [1, "meia estrela"],
    [2, "1 estrela"],
    [3, "1 estrela e meia"],
    [4, "2 estrelas"],
    [5, "2 estrelas e meia"],
    [6, "3 estrelas"],
    [7, "3 estrelas e meia"],
    [8, "4 estrelas"],
    [9, "4 estrelas e meia"],
    [10, "5 estrelas"],
  ])("textoDaNota_Com%i_%s", (nota, esperado) => {
    // Arrange
    const gravada = nota;

    // Act
    const texto = textoDaNota(gravada);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("estrelasDaNota", () => {
  it("estrelasDaNota_Com9_QuatroCheiasEUmaMeia", () => {
    // Arrange
    const nota = 9;

    // Act
    const estrelas = estrelasDaNota(nota);

    // Assert
    expect(estrelas).toEqual(["cheia", "cheia", "cheia", "cheia", "meia"]);
  });
});

describe("estrelasDaNota, nos limites", () => {
  it.each<[number, string[]]>([
    [1, ["meia", "vazia", "vazia", "vazia", "vazia"]],
    [2, ["cheia", "vazia", "vazia", "vazia", "vazia"]],
    [5, ["cheia", "cheia", "meia", "vazia", "vazia"]],
    [10, ["cheia", "cheia", "cheia", "cheia", "cheia"]],
  ])("estrelasDaNota_Com%i_%j", (nota, esperado) => {
    // Arrange
    const gravada = nota;

    // Act
    const estrelas = estrelasDaNota(gravada);

    // Assert
    expect(estrelas).toEqual(esperado);
  });
});
