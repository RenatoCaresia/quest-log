import { describe, expect, it } from "vitest";
import { anosDeConclusao, contarPorStatus, filtrarBacklog, SEM_FILTROS, type ItemFiltravel } from "./filtros";

const SAO_PAULO = "America/Sao_Paulo";

/** Um item do backlog com o mínimo que os filtros olham; o resto vem do `extra`. */
function item(id: string, extra: Partial<ItemFiltravel> = {}): ItemFiltravel & { id: string } {
  return { id, midia: "livro", status: "quero", favorito: false, statusDesde: "2026-11-12T15:00:00Z", dataDoStatus: null, ...extra };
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

  // O Esquema "Ano de conclusão, no fuso de quem usa", com o limite da virada do ano em São
  // Paulo (UTC-3): um segundo antes, o valor exato e um segundo depois, contra os dois anos.
  it.each([
    ["31/12/2026 23:59:59", "2027-01-01T02:59:59Z", 2026, true],
    ["31/12/2026 23:59:59", "2027-01-01T02:59:59Z", 2027, false],
    ["01/01/2027 00:00:00", "2027-01-01T03:00:00Z", 2026, false],
    ["01/01/2027 00:00:00", "2027-01-01T03:00:00Z", 2027, true],
    ["01/01/2027 00:00:01", "2027-01-01T03:00:01Z", 2026, false],
    ["01/01/2027 00:00:01", "2027-01-01T03:00:01Z", 2027, true],
  ])("filtrarBacklog_ConcluidoEm %s EmSaoPaulo (%s)_ConcluidosEm %i_Aparece %s", (_quando, instante, ano, aparece) => {
    // Arrange
    const itens = [item("hobbit", { status: "concluido", statusDesde: instante })];

    // Act
    const visiveis = filtrarBacklog(itens, { ...SEM_FILTROS, ano }, SAO_PAULO);

    // Assert
    expect(ids(visiveis)).toEqual(aparece ? ["hobbit"] : []);
  });

  it("filtrarBacklog_MesmoInstanteEmUtc_JaEstaNoAnoSeguinte", () => {
    // Arrange: 23h59 de 31/12/2026 em São Paulo são 2h59 de 1º/1/2027 em UTC
    const itens = [item("hobbit", { status: "concluido", statusDesde: "2027-01-01T02:59:59Z" })];

    // Act
    const visiveis = filtrarBacklog(itens, { ...SEM_FILTROS, ano: 2027 }, "UTC");

    // Assert
    expect(ids(visiveis)).toEqual(["hobbit"]);
  });

  it("filtrarBacklog_ConclusaoDesmarcadaEm2026_NaoApareceEmConcluidosEm2026", () => {
    // Arrange: desmarcar a conclusão volta para Em andamento, desde o dia em que desmarcou
    const itens = [item("hobbit", { status: "em_andamento", statusDesde: "2026-12-20T15:00:00Z" })];

    // Act
    const visiveis = filtrarBacklog(itens, { ...SEM_FILTROS, ano: 2026 }, SAO_PAULO);

    // Assert
    expect(ids(visiveis)).toEqual([]);
  });
});

describe("anosDeConclusao", () => {
  it("anosDeConclusao_ConcluidosEmVariosAnos_DevolveCadaAnoUmaVezDoMaisNovoAoMaisAntigo", () => {
    // Arrange: o Hobbit foi concluído às 23h de 31/12/2025 em São Paulo (já 2026 em UTC)
    const itens = [
      item("duna", { status: "concluido", statusDesde: "2026-03-10T15:00:00Z" }),
      item("hobbit", { status: "concluido", statusDesde: "2026-01-01T02:00:00Z" }),
      item("hades", { status: "quero", statusDesde: "2024-05-01T15:00:00Z" }),
      item("arcane", { status: "concluido", statusDesde: "2026-11-20T15:00:00Z" }),
    ];

    // Act
    const anos = anosDeConclusao(itens, SAO_PAULO);

    // Assert
    expect(anos).toEqual([2026, 2025]);
  });

  // Apontado pelo Stryker: no teste acima os anos já chegam em ordem, e tirar a ordenação passava.
  it("anosDeConclusao_ConcluidosForaDeOrdem_OrdenaDoMaisNovoAoMaisAntigo", () => {
    // Arrange
    const itens = [
      item("duna", { status: "concluido", statusDesde: "2024-06-10T15:00:00Z" }),
      item("hobbit", { status: "concluido", statusDesde: "2026-03-10T15:00:00Z" }),
      item("arcane", { status: "concluido", statusDesde: "2025-08-20T15:00:00Z" }),
    ];

    // Act
    const anos = anosDeConclusao(itens, SAO_PAULO);

    // Assert
    expect(anos).toEqual([2026, 2025, 2024]);
  });
});

describe("contarPorStatus", () => {
  it("contarPorStatus_BacklogMisturado_ContaCadaStatusEOTotal", () => {
    // Arrange
    const itens = [
      item("duna", { status: "em_andamento" }),
      item("hades"),
      item("arcane", { status: "pausado" }),
      item("hobbit", { status: "concluido" }),
      item("interestelar", { status: "concluido" }),
    ];

    // Act
    const contagem = contarPorStatus(itens);

    // Assert
    expect(contagem).toEqual({ todos: 5, quero: 1, em_andamento: 1, pausado: 1, concluido: 2, abandonado: 0 });
  });
});

// Tabela de decisão da regra "os filtros de mídia, status, favoritos e ano se combinam": os
// quatro filtros ligados ou desligados, uma linha por combinação, sobre o mesmo backlog.
describe("filtrarBacklog combinando os filtros", () => {
  const BACKLOG = [
    item("duna", { midia: "livro", status: "concluido", favorito: true, statusDesde: "2026-03-10T15:00:00Z" }),
    // Concluído em 2026, desmarcado e concluído de novo em 2027: o ano é o da conclusão atual.
    item("hobbit", { midia: "livro", status: "concluido", favorito: false, statusDesde: "2027-02-01T15:00:00Z" }),
    item("torto", { midia: "livro", status: "quero", favorito: true }),
    item("hades", { midia: "jogo", status: "concluido", favorito: true, statusDesde: "2026-08-01T15:00:00Z" }),
    item("elden", { midia: "jogo", status: "pausado", favorito: false }),
  ];

  it.each([
    // mídia, status, favoritos, ano, visíveis
    [null, null, false, null, ["duna", "hobbit", "torto", "hades", "elden"]],
    [null, null, false, 2026, ["duna", "hades"]],
    [null, null, true, null, ["duna", "torto", "hades"]],
    [null, null, true, 2026, ["duna", "hades"]],
    [null, "concluido", false, null, ["duna", "hobbit", "hades"]],
    [null, "concluido", false, 2026, ["duna", "hades"]],
    [null, "concluido", true, null, ["duna", "hades"]],
    [null, "concluido", true, 2026, ["duna", "hades"]],
    ["livro", null, false, null, ["duna", "hobbit", "torto"]],
    ["livro", null, false, 2026, ["duna"]],
    ["livro", null, true, null, ["duna", "torto"]],
    ["livro", null, true, 2026, ["duna"]],
    ["livro", "concluido", false, null, ["duna", "hobbit"]],
    ["livro", "concluido", false, 2026, ["duna"]],
    ["livro", "concluido", true, null, ["duna"]],
    ["livro", "concluido", true, 2026, ["duna"]],
    // Os filtros se somam: escolher o ano não muda o status (decisão de 06/12/2026).
    [null, "quero", false, 2026, []],
  ] as const)("filtrarBacklog_Midia %s_Status %s_SoFavoritos %s_Ano %s_Mostra %j", (midia, status, soFavoritos, ano, esperados) => {
    // Act
    const visiveis = filtrarBacklog(BACKLOG, { midia, status, soFavoritos, ano }, SAO_PAULO);

    // Assert
    expect(ids(visiveis)).toEqual(esperados);
  });
});

// "O filtro Concluídos em segue a data da pessoa" (docs/features/ql-04-backlog.feature): o livro foi
// registrado em 2026, com uma data que a pessoa disse.
describe("Concluídos em, com a data da pessoa", () => {
  it.each([
    ["2025-12-28", 2025, true],
    ["2025-12-31", 2025, true],
    ["2026-01-01", 2025, false],
    ["2025-12-28", 2026, false],
    [null, 2026, true],
  ])("filtrarBacklog_DataDaPessoa%sEmConcluidosEm%i_%s", (dataDoStatus, ano, aparece) => {
    // Arrange
    const itens = [item("duna", { status: "concluido", dataDoStatus })];

    // Act
    const visiveis = filtrarBacklog(itens, { ...SEM_FILTROS, ano }, SAO_PAULO);

    // Assert
    expect(ids(visiveis)).toEqual(aparece ? ["duna"] : []);
  });

  it("anosDeConclusao_DataDaPessoaNoAnoPassado_OfereceOAnoPassado", () => {
    // Arrange
    const itens = [item("duna", { status: "concluido", dataDoStatus: "2025-12-28" }), item("hobbit", { status: "concluido" })];

    // Act
    const anos = anosDeConclusao(itens, SAO_PAULO);

    // Assert
    expect(anos).toEqual([2026, 2025]);
  });
});
