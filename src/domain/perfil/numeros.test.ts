import { describe, expect, it } from "vitest";
import { mediaDasNotas } from "./numeros";

/** n notas de 3,5 estrelas (7) e m de 4 estrelas (8), como o banco guarda. */
const notas = (n: number, m: number) => [...Array<number>(n).fill(7), ...Array<number>(m).fill(8)];

describe("mediaDasNotas", () => {
  // Os exemplos do Gherkin ("Os números de cada mídia") e os valores-limite do arredondamento:
  // com 50 notas, 3,74 fica 3,7, e a metade exata (3,75) e um acima (3,76) sobem para 3,8.
  it.each([
    ["4, 4,5 e 3", 3.8, [8, 9, 6]],
    ["5", 5, [10]],
    ["3,5 e 4", 3.8, [7, 8]],
    ["meia estrela", 0.5, [1]],
    ["média 3,74", 3.7, notas(26, 24)],
    ["média 3,75", 3.8, notas(25, 25)],
    ["média 3,76", 3.8, notas(24, 26)],
  ])("mediaDasNotas_Notas %s_Media%s", (_, esperada, dadas) => {
    // Arrange
    const guardadas = dadas;

    // Act
    const media = mediaDasNotas(guardadas);

    // Assert
    expect(media).toBe(esperada);
  });

  it("mediaDasNotas_NenhumaNota_Null", () => {
    // Arrange
    const guardadas: number[] = [];

    // Act
    const media = mediaDasNotas(guardadas);

    // Assert: a tela mostra "sem nota"
    expect(media).toBeNull();
  });
});
