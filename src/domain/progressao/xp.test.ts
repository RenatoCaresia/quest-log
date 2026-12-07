import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { eventosDeXp, xpDeConcluir, xpDoItem, type EstadoDoItem } from "./xp";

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

  // O XP de um item é sempre o do estado atual: o XP da mídia, se está concluído, mais 200,
  // se tem nota (docs/regras-do-jogo.md). Uma linha por célula; null é fora do backlog.
  it.each<[string, number, EstadoDoItem | null]>([
    ["fora do backlog", 0, null],
    ["filme em Quero", 0, { midia: "filme", status: "quero", nota: null }],
    ["filme em andamento", 0, { midia: "filme", status: "em_andamento", nota: null }],
    ["filme pausado", 0, { midia: "filme", status: "pausado", nota: null }],
    ["filme abandonado", 0, { midia: "filme", status: "abandonado", nota: null }],
    ["filme concluído sem nota", 500, { midia: "filme", status: "concluido", nota: null }],
    ["filme concluído com meia estrela", 700, { midia: "filme", status: "concluido", nota: 1 }],
    ["filme concluído com 5 estrelas", 700, { midia: "filme", status: "concluido", nota: 10 }],
    ["jogo concluído com nota", 2200, { midia: "jogo", status: "concluido", nota: 10 }],
  ])("xpDoItem_%s_%i", (_caso, esperado, item) => {
    // Act
    const xp = xpDoItem(item);

    // Assert
    expect(xp).toBe(esperado);
  });
});

describe("eventosDeXp", () => {
  it("eventosDeXp_ConcluirUmFilme_GanhaOXpDaConclusao", () => {
    // Arrange
    const antes: EstadoDoItem = { midia: "filme", status: "em_andamento", nota: null };
    const depois: EstadoDoItem = { midia: "filme", status: "concluido", nota: null };

    // Act
    const eventos = eventosDeXp(antes, depois);

    // Assert
    expect(eventos).toEqual([{ motivo: "conclusao", xp: 500 }]);
  });
});
