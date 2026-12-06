import { describe, expect, it } from "vitest";
import { precisaDoPrimeiroAcesso } from "./primeiro-acesso";

describe("precisaDoPrimeiroAcesso", () => {
  it("precisaDoPrimeiroAcesso_SemItensESemTerPulado_MostraOPrimeiroAcesso", () => {
    // Arrange
    const situacao = { itens: 0, pulou: false };

    // Act
    const precisa = precisaDoPrimeiroAcesso(situacao);

    // Assert
    expect(precisa).toBe(true);
  });

  it("precisaDoPrimeiroAcesso_Com3ItensESemTerPulado_VaiParaOInicio", () => {
    // Arrange
    const situacao = { itens: 3, pulou: false };

    // Act
    const precisa = precisaDoPrimeiroAcesso(situacao);

    // Assert
    expect(precisa).toBe(false);
  });
});
