import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import type { StatusDoItem } from "@/domain/backlog/status";
import { quandoFoiCumprida, type Historico, type ItemParaConquistas } from "./conquistas";

// Critérios em docs/features/ql-06-conquistas.feature; regras em docs/regras-do-jogo.md.
const FUSO = "America/Sao_Paulo";

function item(midia: Midia, status: StatusDoItem, statusDesde: string, avaliadoEm: string | null = null): ItemParaConquistas {
  return { midia, status, statusDesde, avaliadoEm };
}

function historicoCom(itens: ItemParaConquistas[], sideQuestsCompletadasEm: string[] = []): Historico {
  return { itens, sideQuestsCompletadasEm };
}

describe("quandoFoiCumprida", () => {
  it("quandoFoiCumprida_PrimeiroPassoComUmItemConcluido_DataDaConclusao", () => {
    // Arrange
    const matrix = item("filme", "concluido", "2026-12-03T15:00:00.000Z");

    // Act
    const quando = quandoFoiCumprida("primeiro-passo", historicoCom([matrix]), FUSO);

    // Assert
    expect(quando).toBe("2026-12-03T15:00:00.000Z");
  });
});
