import { describe, expect, it } from "vitest";
import { CHAVE_DE_QUEM_PULOU, pulouOPrimeiroAcesso, textoDoContador } from "./primeiro-acesso";

describe("textoDoContador", () => {
  // O contador do Gherkin: "faltando 3 itens", "faltando 1 item" e "não falta nenhum".
  // Valores-limite: 0, 2, 3 e 4 itens (com 4, nada de "4 de 3").
  it.each([
    [0, "0 de 3 · faltam 3"],
    [1, "1 de 3 · faltam 2"],
    [2, "2 de 3 · falta 1"],
    [3, "Pronto! Não falta nenhum item."],
    [4, "Pronto! Não falta nenhum item."],
  ])("textoDoContador_Com%iItens_Mostra%s", (itens, esperado) => {
    // Arrange
    const noBacklog = itens;

    // Act
    const texto = textoDoContador(noBacklog);

    // Assert
    expect(texto).toBe(esperado);
  });

  // O cenário "No primeiro acesso, um concluído libera o Início" (docs/features/ql-03-adicionar.feature).
  it.each([
    [1, 0, "1 de 3 · faltam 2"],
    [1, 1, "Pronto! Com um concluído, o Início já está liberado."],
    [3, 1, "Pronto! Não falta nenhum item."],
  ])("textoDoContador_Com%iItensE%iConcluidos_Mostra%s", (itens, concluidos, esperado) => {
    // Act
    const texto = textoDoContador(itens, concluidos);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("pulouOPrimeiroAcesso", () => {
  // Só o true conta: uma conta antiga (sem a chave) ou um valor estranho não pula nada.
  it.each([
    [{ [CHAVE_DE_QUEM_PULOU]: true }, true],
    [{ [CHAVE_DE_QUEM_PULOU]: false }, false],
    [{ [CHAVE_DE_QUEM_PULOU]: "true" }, false],
    [{}, false],
    [null, false],
    [undefined, false],
  ])("pulouOPrimeiroAcesso_ComMetadados%j_Devolve%s", (metadados, esperado) => {
    // Arrange
    const dados = metadados;

    // Act
    const pulou = pulouOPrimeiroAcesso(dados);

    // Assert
    expect(pulou).toBe(esperado);
  });
});
