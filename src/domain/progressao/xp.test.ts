import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import type { StatusDoItem } from "@/domain/backlog/status";
import { eventosDeXp, xpDeConcluir, xpDoItem, type EstadoDoItem, type EventoDeXp } from "./xp";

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

/** Um item no status dado; filme e sem nota, se nada for dito. */
function um(status: StatusDoItem, nota: number | null = null, midia: Midia = "filme"): EstadoDoItem {
  return { midia, status, nota };
}

// Tabela de decisão dos eventos de uma mudança (docs/features/ql-05-xp-e-niveis.feature):
// [caso, antes, depois, eventos]. null é fora do backlog.
describe("eventosDeXp, por mudança", () => {
  it.each<[string, EstadoDoItem | null, EstadoDoItem | null, EventoDeXp[]]>([
    ["adicionar ao backlog", null, um("quero"), []],
    ["concluir vindo de Quero", um("quero"), um("concluido"), [{ motivo: "conclusao", xp: 500 }]],
    ["concluir vindo de Pausado", um("pausado"), um("concluido"), [{ motivo: "conclusao", xp: 500 }]],
    ["concluir vindo de Abandonado", um("abandonado"), um("concluido"), [{ motivo: "conclusao", xp: 500 }]],
    ["concluir uma série", um("em_andamento", null, "serie"), um("concluido", null, "serie"), [{ motivo: "conclusao", xp: 1500 }]],
    ["a primeira nota", um("concluido"), um("concluido", 8), [{ motivo: "nota", xp: 200 }]],
    ["trocar a nota", um("concluido", 6), um("concluido", 8), []],
    ["concluir já com nota", um("em_andamento"), um("concluido", 8), [{ motivo: "conclusao", xp: 500 }, { motivo: "nota", xp: 200 }]],
    ["desmarcar sem nota", um("concluido"), um("em_andamento"), [{ motivo: "conclusao", xp: -500 }]],
    ["desmarcar com nota", um("concluido", 8), um("em_andamento"), [{ motivo: "conclusao", xp: -500 }, { motivo: "nota", xp: -200 }]],
    ["tirar um jogo concluído com nota", um("concluido", 10, "jogo"), null, [{ motivo: "conclusao", xp: -2000 }, { motivo: "nota", xp: -200 }]],
    ["tirar um item em Quero", um("quero"), null, []],
    ["retroativo: um jogo concluído com nota", null, um("concluido", 10, "jogo"), [{ motivo: "conclusao", xp: 2000 }, { motivo: "nota", xp: 200 }]],
    ["Quero para Em andamento", um("quero"), um("em_andamento"), []],
    ["Quero para Abandonado", um("quero"), um("abandonado"), []],
    ["Em andamento para Quero", um("em_andamento"), um("quero"), []],
    ["Em andamento para Pausado", um("em_andamento"), um("pausado"), []],
    ["Em andamento para Abandonado", um("em_andamento"), um("abandonado"), []],
    ["Pausado para Quero", um("pausado"), um("quero"), []],
    ["Pausado para Em andamento", um("pausado"), um("em_andamento"), []],
    ["Pausado para Abandonado", um("pausado"), um("abandonado"), []],
    ["Abandonado para Quero", um("abandonado"), um("quero"), []],
    ["Abandonado para Em andamento", um("abandonado"), um("em_andamento"), []],
  ])("eventosDeXp_%s", (_caso, antes, depois, esperado) => {
    // Act
    const eventos = eventosDeXp(antes, depois);

    // Assert
    expect(eventos).toEqual(esperado);
  });
});
