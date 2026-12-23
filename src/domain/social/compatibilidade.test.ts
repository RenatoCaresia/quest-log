import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { combinar, compararNotas, compararPorMidia, MINIMO_EM_COMUM, naOrdemDoGosto, notasParecidas, type ParDeNotas } from "./compatibilidade";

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

describe("compararPorMidia", () => {
  const titulo = (midia: Midia, nome: string, minha: number, dele: number) => ({ midia, titulo: nome, minha, dele });
  const seis = [10, 9, 8, 7, 6, 5].map((nota) => titulo("filme", "Filme " + nota, nota, nota));
  const quatro = [4, 3, 2, 1].map((nota) => titulo("jogo", "Jogo " + nota, nota, nota));

  it("compararPorMidia_SeisFilmesEQuatroJogos_AGeralJuntaAsDezNotas", () => {
    // Act
    const { geral, porMidia } = compararPorMidia([...seis, ...quatro]);
    // Assert
    expect(geral).toEqual({ emComum: 10, parecidas: 10, resultado: { tipo: "combinam", porcentagem: 100 } });
    expect(porMidia.filme).toEqual({ emComum: 6, parecidas: 6, resultado: { tipo: "faltam", quantos: 4 } });
    expect(porMidia.jogo).toEqual({ emComum: 4, parecidas: 4, resultado: { tipo: "faltam", quantos: 6 } });
  });

  it("compararPorMidia_AsQuatroMidias_NaOrdemDaTelaMesmoSemNada", () => {
    // Act
    const { geral, porMidia } = compararPorMidia([]);
    // Assert
    const nada = { emComum: 0, parecidas: 0, resultado: { tipo: "faltam", quantos: 10 } };
    expect(Object.keys(porMidia)).toEqual(["filme", "serie", "jogo", "livro"]);
    expect([geral, ...Object.values(porMidia)]).toEqual([nada, nada, nada, nada, nada]);
  });

  it.each(["filme", "serie", "jogo", "livro"] as const)("compararPorMidia_UmTituloSoDe_%s_ContaNaMidiaDele", (midia) => {
    // Act
    const { porMidia } = compararPorMidia([titulo(midia, "Duna", 8, 8)]);
    // Assert
    const comTitulo = Object.entries(porMidia).filter(([, comparacao]) => comparacao.emComum === 1);
    expect(comTitulo.map(([nome]) => nome)).toEqual([midia]);
  });

  it("compararPorMidia_CombinamEmFilmesENaoEmJogos_CadaMidiaTemASua", () => {
    // Arrange
    const notas = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
    const filmes = notas.map((nota) => titulo("filme", "Filme " + nota, nota, nota));
    const jogos = notas.map((nota) => titulo("jogo", "Jogo " + nota, nota, 11 - nota));
    // Act
    const { geral, porMidia } = compararPorMidia([...filmes, ...jogos]);
    // Assert
    expect(porMidia.filme.resultado).toEqual({ tipo: "combinam", porcentagem: 100 });
    expect(porMidia.jogo.resultado).toEqual({ tipo: "opostos" });
    expect(geral.resultado).toEqual({ tipo: "combinam", porcentagem: 0 });
  });
});

describe("naOrdemDoGosto", () => {
  const par = (titulo: string, minha: number, dele: number) => ({ titulo, minha, dele });

  it.each([
    ["a maior soma primeiro", [par("Duna", 6, 6), par("Matrix", 10, 9)], ["Matrix", "Duna"]],
    ["na mesma soma, a menor diferença", [par("Duna", 10, 6), par("Matrix", 8, 8), par("Ran", 7, 9)], ["Matrix", "Ran", "Duna"]],
    ["nas mesmas notas, a ordem alfabética", [par("Zelda", 8, 8), par("Ágata", 8, 8), par("Bacurau", 8, 8)], ["Ágata", "Bacurau", "Zelda"]],
  ])("naOrdemDoGosto_%s", (_caso, titulos, esperado) => {
    // Arrange
    const antes = [...titulos];
    // Act
    const ordem = naOrdemDoGosto(titulos);
    // Assert
    expect(ordem.map(({ titulo }) => titulo)).toEqual(esperado);
    expect(titulos).toEqual(antes);
  });
});
