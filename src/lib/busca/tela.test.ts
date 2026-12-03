import { describe, expect, it } from "vitest";
import { notaNaCapa } from "./tela";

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
