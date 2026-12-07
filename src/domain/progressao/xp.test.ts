import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { xpDeConcluir, xpDoItem } from "./xp";

// Critérios em docs/features/ql-05-xp-e-niveis.feature.
describe("xpDeConcluir", () => {
  it("xpDeConcluir_Filme_500", () => {
    // Act
    const xp = xpDeConcluir("filme");

    // Assert
    expect(xp).toBe(500);
  });

  // Esquema do Cenário "XP de concluir, por mídia".
  it.each<[Midia, number]>([
    ["filme", 500],
    ["serie", 1500],
    ["livro", 1500],
    ["jogo", 2000],
  ])("xpDeConcluir_%s_%i", (midia, esperado) => {
    // Act
    const xp = xpDeConcluir(midia);

    // Assert
    expect(xp).toBe(esperado);
  });
});

describe("xpDoItem", () => {
  it("xpDoItem_FilmeConcluidoSemNota_500", () => {
    // Act
    const xp = xpDoItem({ midia: "filme", status: "concluido", nota: null });

    // Assert
    expect(xp).toBe(500);
  });
});
