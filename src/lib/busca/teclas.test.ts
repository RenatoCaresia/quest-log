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

  it("destinoNaGrade_SetaParaCimaNaPrimeiraLinha_VoltaParaOCampo", () => {
    // Arrange: o foco no segundo resultado, ainda na primeira linha

    // Act
    const destino = destinoNaGrade("ArrowUp", 1, 12, 2);

    // Assert
    expect(destino).toBe("campo");
  });

  it("destinoNaGrade_SetaParaADireitaNoUltimo_FicaNoUltimo", () => {
    // Arrange: o foco no último dos 12

    // Act
    const destino = destinoNaGrade("ArrowRight", 11, 12, 2);

    // Assert
    expect(destino).toBe(11);
  });
});
