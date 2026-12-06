import { describe, expect, it } from "vitest";
import { notaValida } from "./nota";

describe("notaValida", () => {
  it("notaValida_Com1_MeiaEstrelaEValida", () => {
    // Arrange
    const nota = 1;

    // Act
    const valida = notaValida(nota);

    // Assert
    expect(valida).toBe(true);
  });

  it("notaValida_Com0_ERecusada", () => {
    // Arrange: abaixo de meia estrela
    const nota = 0;

    // Act
    const valida = notaValida(nota);

    // Assert
    expect(valida).toBe(false);
  });

  it("notaValida_Com11_ERecusada", () => {
    // Arrange: acima de 5 estrelas
    const nota = 11;

    // Act
    const valida = notaValida(nota);

    // Assert
    expect(valida).toBe(false);
  });

  it("notaValida_ComUmQuebrado_ERecusada", () => {
    // Arrange: de meia em meia estrela, então a nota guardada é sempre inteira
    const nota = 2.5;

    // Act
    const valida = notaValida(nota);

    // Assert
    expect(valida).toBe(false);
  });
});
