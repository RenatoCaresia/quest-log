import { describe, expect, it } from "vitest";
import { faltamNoPrimeiroAcesso, precisaDoPrimeiroAcesso } from "./primeiro-acesso";

describe("precisaDoPrimeiroAcesso", () => {
  // Cada linha é um exemplo do Esquema do Cenário "Quando o primeiro acesso aparece",
  // de docs/features/ql-01-conta.feature, para quem não pulou: [itens, resultado].
  // Valores-limite: nenhum item (0), um abaixo do pedido (2), o pedido (3) e um acima (4).
  it.each([
    [0, "MostraOPrimeiroAcesso"],
    [2, "MostraOPrimeiroAcesso"],
    [3, "VaiParaOInicio"],
    [4, "VaiParaOInicio"],
  ])("precisaDoPrimeiroAcesso_Com%iItensESemTerPulado_%s", (itens, resultado) => {
    // Arrange
    const situacao = { itens, pulou: false };

    // Act
    const precisa = precisaDoPrimeiroAcesso(situacao);

    // Assert
    expect(precisa).toBe(resultado === "MostraOPrimeiroAcesso");
  });

  // Última linha dos Exemplos: quem pulou não vê mais o pedido, mesmo sem nenhum item.
  it("precisaDoPrimeiroAcesso_SemItensMasPulou_VaiParaOInicio", () => {
    // Arrange
    const situacao = { itens: 0, pulou: true };

    // Act
    const precisa = precisaDoPrimeiroAcesso(situacao);

    // Assert
    expect(precisa).toBe(false);
  });
});

describe("faltamNoPrimeiroAcesso", () => {
  it("faltamNoPrimeiroAcesso_SemItens_Faltam3", () => {
    // Arrange
    const itens = 0;

    // Act
    const faltam = faltamNoPrimeiroAcesso(itens);

    // Assert
    expect(faltam).toBe(3);
  });

  it("faltamNoPrimeiroAcesso_Com2Itens_Falta1", () => {
    // Arrange
    const itens = 2;

    // Act
    const faltam = faltamNoPrimeiroAcesso(itens);

    // Assert
    expect(faltam).toBe(1);
  });

  // Quem já tinha itens (ou adicionou mais de 3) não vê um número negativo.
  it("faltamNoPrimeiroAcesso_Com4Itens_NaoFaltaNenhum", () => {
    // Arrange
    const itens = 4;

    // Act
    const faltam = faltamNoPrimeiroAcesso(itens);

    // Assert
    expect(faltam).toBe(0);
  });
});
