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
    const situacao = { itens, concluidos: 0, pulou: false };

    // Act
    const precisa = precisaDoPrimeiroAcesso(situacao);

    // Assert
    expect(precisa).toBe(resultado === "MostraOPrimeiroAcesso");
  });

  // Última linha dos Exemplos: quem pulou não vê mais o pedido, mesmo sem nenhum item.
  it("precisaDoPrimeiroAcesso_SemItensMasPulou_VaiParaOInicio", () => {
    // Arrange
    const situacao = { itens: 0, concluidos: 0, pulou: true };

    // Act
    const precisa = precisaDoPrimeiroAcesso(situacao);

    // Assert
    expect(precisa).toBe(false);
  });

  // Quem já concluiu um item não vê mais o pedido (decidido em 09/12/2026): as linhas novas
  // dos Exemplos, [itens, concluídos, resultado]. Valores-limite dos concluídos: nenhum (0),
  // o primeiro (1) e um acima (2), com menos itens que o pedido.
  it.each([
    [2, 0, "MostraOPrimeiroAcesso"],
    [1, 1, "VaiParaOInicio"],
    [2, 1, "VaiParaOInicio"],
    [2, 2, "VaiParaOInicio"],
  ])("precisaDoPrimeiroAcesso_Com%iItensE%iConcluidos_%s", (itens, concluidos, resultado) => {
    // Arrange
    const situacao = { itens, concluidos, pulou: false };

    // Act
    const precisa = precisaDoPrimeiroAcesso(situacao);

    // Assert
    expect(precisa).toBe(resultado === "MostraOPrimeiroAcesso");
  });
});

describe("faltamNoPrimeiroAcesso", () => {
  // O contador da tela: "faltando 3 itens", "faltando 1 item" e "não falta nenhum".
  // Valores-limite: 0, um abaixo do pedido (2), o pedido (3) e um acima (4), que não fica negativo.
  it.each([
    [0, 3],
    [2, 1],
    [3, 0],
    [4, 0],
  ])("faltamNoPrimeiroAcesso_Com%iItens_Faltam%i", (itens, esperado) => {
    // Arrange
    const noBacklog = itens;

    // Act
    const faltam = faltamNoPrimeiroAcesso(noBacklog);

    // Assert
    expect(faltam).toBe(esperado);
  });
});
