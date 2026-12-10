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

  // O primeiro item concluído de todos: o mais antigo entre as conclusões de agora.
  it.each<[string, ItemParaConquistas[], string | null]>([
    ["SemItens_Null", [], null],
    ["SoEmQueroEAbandonado_Null", [item("filme", "quero", "2026-12-01T12:00:00.000Z"), item("jogo", "abandonado", "2026-12-02T12:00:00.000Z")], null],
    ["UmConcluidoEntreOutros_DataDele", [item("filme", "quero", "2026-12-01T12:00:00.000Z"), item("livro", "concluido", "2026-12-05T12:00:00.000Z")], "2026-12-05T12:00:00.000Z"],
    ["OMaisAntigoDepoisNaLista_OMaisAntigo", [item("filme", "concluido", "2026-12-05T12:00:00.000Z"), item("serie", "concluido", "2026-11-20T12:00:00.000Z")], "2026-11-20T12:00:00.000Z"],
  ])("quandoFoiCumprida_PrimeiroPasso%s", (_caso, itens, esperado) => {
    // Act
    const quando = quandoFoiCumprida("primeiro-passo", historicoCom(itens), FUSO);

    // Assert
    expect(quando).toBe(esperado);
  });
});
