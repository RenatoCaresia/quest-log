import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "../backlog/status";
import { opcoesDeFavorito, podeSerFavorita, type ObraDoBacklog } from "./favoritos";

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
