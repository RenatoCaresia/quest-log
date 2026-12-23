import { describe, expect, it } from "vitest";
import { CHAVE_DE_QUEM_PULOU, pulouOPrimeiroAcesso, textoDoContador } from "./primeiro-acesso";

describe("textoDoContador", () => {
  // A estante é opcional e continua contando depois da terceira obra.
  it.each([
    [0, "0 na estante"],
    [1, "1 na estante"],
    [2, "2 na estante"],
    [3, "3 na estante"],
    [4, "4 na estante"],
  ])("textoDoContador_Com%iItens_Mostra%s", (itens, esperado) => {
    // Arrange
    const noBacklog = itens;

    // Act
    const texto = textoDoContador(noBacklog);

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
