import { describe, expect, it } from "vitest";
import { filtrarBacklog, SEM_FILTROS, type ItemFiltravel } from "./filtros";

const SAO_PAULO = "America/Sao_Paulo";

/** Um item do backlog com o mínimo que os filtros olham; o resto vem do `extra`. */
function item(id: string, extra: Partial<ItemFiltravel> = {}): ItemFiltravel & { id: string } {
  return { id, midia: "livro", status: "quero", favorito: false, statusDesde: "2026-11-12T15:00:00Z", ...extra };
}

const ids = (itens: readonly { id: string }[]) => itens.map((it) => it.id);

describe("filtrarBacklog", () => {
  it("filtrarBacklog_SemFiltros_DevolveTodosNaMesmaOrdem", () => {
    // Arrange
    const itens = [item("duna"), item("hades", { midia: "jogo" }), item("arcane", { midia: "serie" })];

    // Act
    const visiveis = filtrarBacklog(itens, SEM_FILTROS, SAO_PAULO);

    // Assert
    expect(ids(visiveis)).toEqual(["duna", "hades", "arcane"]);
  });

  it("filtrarBacklog_ComMidiaLivro_DevolveSoOsLivros", () => {
    // Arrange
    const itens = [item("duna"), item("hades", { midia: "jogo" }), item("hobbit")];

    // Act
    const visiveis = filtrarBacklog(itens, { ...SEM_FILTROS, midia: "livro" }, SAO_PAULO);

    // Assert
    expect(ids(visiveis)).toEqual(["duna", "hobbit"]);
  });

  it("filtrarBacklog_ComStatusConcluido_DevolveSoOsConcluidos", () => {
    // Arrange
    const itens = [item("duna", { status: "em_andamento" }), item("hobbit", { status: "concluido" }), item("hades")];

    // Act
    const visiveis = filtrarBacklog(itens, { ...SEM_FILTROS, status: "concluido" }, SAO_PAULO);

    // Assert
    expect(ids(visiveis)).toEqual(["hobbit"]);
  });

  it("filtrarBacklog_SoFavoritos_DevolveSoOsComCoracao", () => {
    // Arrange
    const itens = [item("duna", { favorito: true }), item("hades"), item("arcane", { favorito: true, status: "abandonado" })];

    // Act
    const visiveis = filtrarBacklog(itens, { ...SEM_FILTROS, soFavoritos: true }, SAO_PAULO);

    // Assert
    expect(ids(visiveis)).toEqual(["duna", "arcane"]);
  });
});
