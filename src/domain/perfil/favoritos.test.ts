import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "../backlog/status";
import { podeSerFavorita } from "./favoritos";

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
