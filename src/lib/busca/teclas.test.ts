import { describe, expect, it } from "vitest";
import { destinoNaGrade } from "./teclas";

describe("destinoNaGrade", () => {
  it("destinoNaGrade_SetaParaADireita_VaiParaOProximo", () => {
    // Arrange: 12 resultados em 2 colunas, o foco no primeiro

    // Act
    const destino = destinoNaGrade("ArrowRight", 0, 12, 2);

    // Assert
    expect(destino).toBe(1);
  });

  it("destinoNaGrade_SetaParaBaixo_VaiParaALinhaDeBaixo", () => {
    // Arrange: o foco no primeiro; embaixo dele, na mesma coluna, está o terceiro

    // Act
    const destino = destinoNaGrade("ArrowDown", 0, 12, 2);

    // Assert
    expect(destino).toBe(2);
  });
});
