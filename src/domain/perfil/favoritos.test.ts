import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "../backlog/status";
import { conviteDosFavoritos, escolher, levar, lugarDito, opcoesDeFavorito, podeSerFavorita, tirar, type ObraDoBacklog } from "./favoritos";

// Os seis favoritos do Perfil (QL-13): docs/features/ql-13-perfil.feature, fatia 2.

describe("podeSerFavorita", () => {
  // As obras com o coração, em qualquer status, e as concluídas (decidido em 21/12/2026).
  it.each([
    ["quero", false, false],
    ["quero", true, true],
    ["em_andamento", false, false],
    ["em_andamento", true, true],
    ["pausado", false, false],
    ["pausado", true, true],
    ["abandonado", false, false],
    ["abandonado", true, true],
    ["concluido", false, true],
    ["concluido", true, true],
  ] as [StatusDoItem, boolean, boolean][])("podeSerFavorita_%s com o coração %s_%s", (status, coracao, esperado) => {
    // Arrange
    const obra = { status, coracao };

    // Act
    const pode = podeSerFavorita(obra);

    // Assert
    expect(pode).toBe(esperado);
  });
});

describe("opcoesDeFavorito", () => {
  const obra = (id: string, titulo: string, status: StatusDoItem, coracao = false): ObraDoBacklog => ({ id, titulo, status, coracao });
  const DO_GHERKIN = [
    obra("duna", "Duna", "concluido"),
    obra("matrix", "Matrix", "concluido", true),
    obra("ruptura", "Ruptura", "em_andamento", true),
    obra("hobbit", "O Hobbit", "quero"),
    obra("orbita", "Órbita Zero", "concluido"),
  ];
  const ids = (obras: ObraDoBacklog[]) => obras.map((cada) => cada.id);

  it("opcoesDeFavorito_SemProcura_PrimeiroAsDoCoracaoDepoisAsConcluidas", () => {
    // Arrange
    const escolhidas = ["orbita"];

    // Act
    const opcoes = opcoesDeFavorito(DO_GHERKIN, escolhidas, "");

    // Assert: O Hobbit não pode, e a Órbita Zero já está entre os seis
    expect({ comCoracao: ids(opcoes.comCoracao), concluidas: ids(opcoes.concluidas) }).toEqual({
      comCoracao: ["matrix", "ruptura"],
      concluidas: ["duna"],
    });
  });

  it.each([
    ["orbita", ["orbita"]],
    ["  ÓRBITA ", ["orbita"]],
    ["a", ["duna", "matrix", "ruptura", "orbita"]],
    ["xyz", []],
  ])("opcoesDeFavorito_Procurar %j_SoAsQueTemOTexto", (termo, esperadas) => {
    // Arrange
    const escolhidas: string[] = [];

    // Act
    const opcoes = opcoesDeFavorito(DO_GHERKIN, escolhidas, termo);

    // Assert
    expect([...ids(opcoes.comCoracao), ...ids(opcoes.concluidas)].sort()).toEqual([...esperadas].sort());
  });
});

describe("escolher", () => {
  // Entra no primeiro lugar vazio. A prateleira cheia ou a obra que já está nela não mudam nada.
  it.each([
    ["nenhum", [], ["matrix"]],
    ["3", ["duna", "ruptura", "orbita"], ["duna", "ruptura", "orbita", "matrix"]],
    ["5", ["a", "b", "c", "d", "e"], ["a", "b", "c", "d", "e", "matrix"]],
    ["6", ["a", "b", "c", "d", "e", "f"], ["a", "b", "c", "d", "e", "f"]],
    ["o mesmo", ["duna", "matrix"], ["duna", "matrix"]],
  ])("escolher_Com %s_%j", (_, antes, depois) => {
    // Arrange
    const favoritos = antes;

    // Act
    const novos = escolher(favoritos, "matrix");

    // Assert
    expect(novos).toEqual(depois);
  });
});

describe("levar", () => {
  const TRES = ["matrix", "duna", "ruptura"];

  // Os cenários "Mudar a ordem arrastando" e "com as setas", e as pontas da prateleira. O lugar 3 com
  // Matrix veio do Stryker: sem a conferência do fim, ela iria para o fim.
  it.each([
    ["ruptura", 0, ["ruptura", "matrix", "duna"]],
    ["matrix", 1, ["duna", "matrix", "ruptura"]],
    ["matrix", 2, ["duna", "ruptura", "matrix"]],
    ["duna", 1, ["matrix", "duna", "ruptura"]],
    ["matrix", -1, TRES],
    ["ruptura", 3, TRES],
    ["matrix", 3, TRES],
    ["outra", 0, TRES],
  ])("levar_%s para o lugar %i_%j", (id, para, depois) => {
    // Arrange
    const favoritos = TRES;

    // Act
    const novos = levar(favoritos, id, para);

    // Assert
    expect(novos).toEqual(depois);
  });
});

describe("tirar", () => {
  it("tirar_DoMeio_OsOutrosFicamSemBuraco", () => {
    // Arrange
    const favoritos = ["matrix", "duna", "ruptura"];

    // Act
    const novos = tirar(favoritos, "duna");

    // Assert
    expect(novos).toEqual(["matrix", "ruptura"]);
  });
});

describe("conviteDosFavoritos", () => {
  // O esquema "Quantos lugares sobram".
  it.each([
    [0, "Escolher o primeiro"],
    [1, "Escolher mais um"],
    [5, "Escolher mais um"],
    [6, null],
  ])("conviteDosFavoritos_Com %i_%j", (quantos, esperado) => {
    // Arrange
    const favoritos = quantos;

    // Act
    const convite = conviteDosFavoritos(favoritos);

    // Assert
    expect(convite).toBe(esperado);
  });
});

describe("lugarDito", () => {
  it("lugarDito_MatrixNoSegundoDeTres_OQueOLeitorDeTelaOuve", () => {
    // Arrange
    const titulo = "Matrix";

    // Act
    const dito = lugarDito(titulo, 1, 3);

    // Assert
    expect(dito).toBe("Matrix: lugar 2 de 3.");
  });
});
