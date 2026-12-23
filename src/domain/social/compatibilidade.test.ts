import { describe, expect, it } from "vitest";
import { combinar, compararNotas, MINIMO_EM_COMUM, notasParecidas, type ParDeNotas } from "./compatibilidade";

// docs/features/ql-14-compatibilidade.feature. As notas vão de 1 a 10, em meias estrelas, como no banco.
const pares = (minhas: number[], dele: number[]): ParDeNotas[] => minhas.map((minha, i) => ({ minha, dele: dele[i] }));
const repetir = (quantos: number, par: ParDeNotas): ParDeNotas[] => Array.from({ length: quantos }, () => par);

describe("combinar", () => {
  it.each([
    [1, 100],
    [0.786, 79],
    [0.784, 78],
    [0.004, 0],
    [0, 0],
    [-0.01, 0],
    [-0.2, 0],
  ])("combinar_Correlacao_%s_CombinamPorcentagem", (correlacao, porcentagem) => {
    // Act
    const resultado = combinar(correlacao);
    // Assert
    expect(resultado).toEqual({ tipo: "combinam", porcentagem });
  });

  it.each([-0.21, -0.5, -1])("combinar_Correlacao_%s_GostosOpostos", (correlacao) => {
    // Act
    const resultado = combinar(correlacao);
    // Assert
    expect(resultado).toEqual({ tipo: "opostos" });
  });
});

describe("notasParecidas", () => {
  it.each([
    [6, false],
    [7, true],
    [8, true],
    [9, true],
    [10, false],
  ])("notasParecidas_QuatroEstrelasCom_%s_%s", (dele, esperado) => {
    // Act
    const parecidas = notasParecidas({ minha: 8, dele });
    // Assert
    expect(parecidas).toBe(esperado);
  });
});

describe("compararNotas", () => {
  const MINHAS = [10, 10, 9, 9, 8, 8, 7, 7, 6, 5];

  it("compararNotas_AmigoMaisExigente_Combinam100SemNotasParecidas", () => {
    // Arrange
    const doBruno = MINHAS.map((nota) => nota - 4);
    // Act
    const comparacao = compararNotas(pares(MINHAS, doBruno));
    // Assert
    expect(comparacao).toEqual({ emComum: 10, parecidas: 0, resultado: { tipo: "combinam", porcentagem: 100 } });
  });

  it("compararNotas_OQueUmAdoraOOutroNao_GostosOpostos", () => {
    // Act
    const comparacao = compararNotas(pares([10, 10, 8, 8, 7, 7, 6, 6, 4, 4], [4, 4, 6, 6, 7, 7, 8, 8, 10, 10]));
    // Assert
    expect(comparacao).toEqual({ emComum: 10, parecidas: 2, resultado: { tipo: "opostos" } });
  });

  // A conta feita à mão: x = 1 a 10 e y = 2, 1, 4, 3, 6, 5, 8, 7, 10, 9 dão 155/165 = 0,939.
  it("compararNotas_QuaseNaMesmaOrdem_APorcentagemDaCorrelacao", () => {
    // Act
    const comparacao = compararNotas(pares([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], [2, 1, 4, 3, 6, 5, 8, 7, 10, 9]));
    // Assert
    expect(comparacao).toEqual({ emComum: 10, parecidas: 10, resultado: { tipo: "combinam", porcentagem: 94 } });
  });

  it("compararNotas_TrocarDeLugar_DaOMesmoResultado", () => {
    // Arrange
    const [eu, bruno] = [[10, 9, 9, 7, 8, 3, 5, 6, 2, 10], [8, 10, 6, 7, 9, 5, 2, 6, 4, 7]];
    // Act
    const [ida, volta] = [compararNotas(pares(eu, bruno)), compararNotas(pares(bruno, eu))];
    // Assert
    expect(ida).toEqual(volta);
  });

  it.each([
    ["eu", { minha: 10, dele: 0 }],
    ["o amigo", { minha: 0, dele: 10 }],
  ])("compararNotas_%s_DeuAMesmaNotaATudo_SemPorcentagem", (_quem, molde) => {
    // Arrange
    const notas = [10, 9, 9, 7, 8, 3, 5, 6, 2, 10, 4, 1].map((nota) => ({ minha: molde.minha || nota, dele: molde.dele || nota }));
    // Act
    const comparacao = compararNotas(notas);
    // Assert
    expect(comparacao).toEqual({ emComum: 12, parecidas: 4, resultado: { tipo: "mesma-nota" } });
  });

  it("compararNotas_OsDoisDeramAMesmaNotaATudo_SemPorcentagem", () => {
    // Act
    const comparacao = compararNotas(repetir(12, { minha: 10, dele: 10 }));
    // Assert
    expect(comparacao).toEqual({ emComum: 12, parecidas: 12, resultado: { tipo: "mesma-nota" } });
  });

  it.each([
    [0, 10],
    [1, 9],
    [9, 1],
  ])("compararNotas_%sEmComum_Faltam%s", (quantos, faltam) => {
    // Arrange
    const notas = pares(MINHAS, MINHAS).slice(0, quantos);
    // Act
    const comparacao = compararNotas(notas);
    // Assert
    expect(comparacao).toEqual({ emComum: quantos, parecidas: quantos, resultado: { tipo: "faltam", quantos: faltam } });
  });

  it.each([10, 11])("compararNotas_%sEmComum_JaTemPorcentagem", (quantos) => {
    // Arrange
    const notas = pares([...MINHAS, 3], [...MINHAS, 3]).slice(0, quantos);
    // Act
    const comparacao = compararNotas(notas);
    // Assert
    expect(MINIMO_EM_COMUM).toBe(10);
    expect(comparacao).toEqual({ emComum: quantos, parecidas: quantos, resultado: { tipo: "combinam", porcentagem: 100 } });
  });
});
