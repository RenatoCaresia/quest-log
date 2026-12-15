import { describe, expect, it } from "vitest";
import { destinoNaLista } from "./teclas";

// A tabela de decisão do teclado na lista do computador, com 5 resultados.
describe("destinoNaLista", () => {
  it.each([
    ["ArrowUp", 0, "campo"],
    ["ArrowUp", 1, 0],
    ["ArrowUp", 4, 3],
    ["ArrowDown", 0, 1],
    ["ArrowDown", 3, 4],
    ["ArrowDown", 4, 4],
    ["Home", 3, 0],
    ["End", 1, 4],
    ["Escape", 2, "campo"],
    ["Enter", 2, null],
    ["ArrowRight", 2, null],
  ] as const)("destinoNaLista_%s_De%i_Vai%s", (tecla, atual, esperado) => {
    // Act
    const destino = destinoNaLista(tecla, atual, 5);

    // Assert
    expect(destino).toBe(esperado);
  });
});
