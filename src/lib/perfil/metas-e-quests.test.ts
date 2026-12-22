import { describe, expect, it } from "vitest";
import type { QuestDeQuemEntrou } from "@/lib/quests/tela";
import type { MetaDeQuemEntrou } from "@/lib/quests/tela-das-metas";
import { metasEQuestsNaTela } from "./metas-e-quests";

// 22/12/2026, ao meio-dia em São Paulo.
const RELOGIO = { agora: new Date("2026-12-22T15:00:00Z"), fuso: "America/Sao_Paulo" };
const SEM_PAGINAS = new Map<number, number>();

type Estado<T extends { andamento: { estado: unknown } }> = T["andamento"]["estado"];

function quest(id: string, estado: Estado<QuestDeQuemEntrou>, resto: Partial<QuestDeQuemEntrou> & { em?: string } = {}): QuestDeQuemEntrou {
  const { em = "2026-12-10T15:00:00Z", ...campos } = resto;
  return {
    id,
    midia: "jogo",
    quantidade: 3,
    dias: 30,
    terminaEm: "2027-01-09T03:00:00Z",
    andamento: { estado, placar: { atual: estado === "completada" ? 3 : 1, meta: 3 }, completadaEm: estado === "completada" ? em : null, recompensa: 3000 },
    ...campos,
  };
}

function meta(id: string, ano: number, estado: Estado<MetaDeQuemEntrou>, resto: Partial<MetaDeQuemEntrou> & { em?: string } = {}): MetaDeQuemEntrou {
  const { em = `${ano}-11-05T15:00:00Z`, ...campos } = resto;
  return {
    id,
    midia: "filme",
    ano,
    quantidade: 24,
    terminaEm: `${ano + 1}-01-01T03:00:00Z`,
    andamento: { estado, placar: { atual: estado === "completada" ? 24 : 18, meta: 24 }, completadaEm: estado === "completada" ? em : null, recompensa: 6000 },
    ...campos,
  };
}

const naTela = (quests: QuestDeQuemEntrou[], metas: MetaDeQuemEntrou[], paginasPorAno: ReadonlyMap<number, number> = SEM_PAGINAS) =>
  metasEQuestsNaTela({ quests, metas, paginasPorAno }, RELOGIO);

describe("metasEQuestsNaTela", () => {
  it("metasEQuestsNaTela_MetaDoAnoQuestAtivaECompletada_CadaUmaNaSuaParte", () => {
    // Arrange
    const quests = [quest("ativa", "ativa"), quest("feita", "completada", { em: "2026-12-13T15:00:00Z" })];

    // Act
    const tela = naTela(quests, [meta("filmes", 2026, "ativa")]);

    // Assert
    expect(tela?.anos).toMatchObject([{ titulo: "Metas de 2026", metas: [{ id: "filmes", titulo: "Assistir 24 filmes", placar: "18 / 24", fracao: 0.75 }] }]);
    expect(tela?.ativas).toMatchObject([{ id: "ativa", titulo: "Concluir 3 jogos em 30 dias", placar: "1 / 3" }]);
    expect(tela?.completadas).toEqual([{ id: "feita", titulo: "Concluir 3 jogos em 30 dias", dia: "13 de dezembro", xp: "+3.000 XP" }]);
  });

  it.each<[string, QuestDeQuemEntrou[], MetaDeQuemEntrou[]]>([
    ["nada", [], []],
    ["só uma meta do ano passado que não bateu", [], [meta("m", 2025, "falhou")]],
    ["só uma quest que falhou", [quest("q", "falhou")], []],
    ["só uma quest de que desistiu", [quest("q", "desistida")], []],
  ])("metasEQuestsNaTela_%s_NadaParaMostrar", (_, quests, metas) => {
    // Act + Assert
    expect(naTela(quests, metas)).toBeNull();
  });

  it.each<[string, QuestDeQuemEntrou[], MetaDeQuemEntrou[], [number, number, number]]>([
    ["só uma meta deste ano", [], [meta("m", 2026, "ativa")], [1, 0, 0]],
    ["só uma meta deste ano, já batida", [], [meta("m", 2026, "completada")], [1, 0, 0]],
    ["só uma quest ativa", [quest("q", "ativa")], [], [0, 1, 0]],
    ["só uma quest completada", [quest("q", "completada")], [], [0, 0, 1]],
    ["só uma meta batida no ano passado", [], [meta("m", 2025, "completada")], [0, 0, 1]],
    ["só a meta do ano que vem, criada em dezembro", [], [meta("m", 2027, "ativa")], [1, 0, 0]],
  ])("metasEQuestsNaTela_%s_SoEssaParte", (_, quests, metas, [anos, ativas, completadas]) => {
    // Act
    const tela = naTela(quests, metas);

    // Assert
    expect([tela?.anos.length, tela?.ativas.length, tela?.completadas.length]).toEqual([anos, ativas, completadas]);
  });

  it.each<[string, QuestDeQuemEntrou[], MetaDeQuemEntrou[]]>([
    ["uma meta e uma ativa", [quest("q", "ativa")], [meta("m", 2026, "ativa")]],
    ["uma meta e uma completada", [quest("q", "completada")], [meta("m", 2026, "ativa")]],
    ["uma ativa e uma completada", [quest("q", "ativa"), quest("r", "completada")], []],
  ])("metasEQuestsNaTela_%s_NaoVoltaAoConvite", (_, quests, metas) => {
    // Act + Assert
    expect(naTela(quests, metas)).not.toBeNull();
  });

  it.each([
    [2, ["c2", "c1"]],
    [3, ["c3", "c2", "c1"]],
    [4, ["c4", "c3", "c2"]],
  ])("metasEQuestsNaTela_%iCompletadas_AsTresMaisRecentesPrimeiro", (quantas, esperadas) => {
    // Arrange: c1 é a mais antiga.
    const quests = Array.from({ length: quantas }, (_, i) => quest(`c${i + 1}`, "completada", { em: `2026-10-0${i + 1}T15:00:00Z` }));

    // Act + Assert
    expect(naTela(quests, [])?.completadas.map(({ id }) => id)).toEqual(esperadas);
  });

  it("metasEQuestsNaTela_QuestEMetaAntiga_JuntasPelaDataComOAnoDaMeta", () => {
    // Arrange
    const quests = [quest("velha", "completada", { em: "2025-03-01T15:00:00Z" }), quest("nova", "completada", { em: "2026-02-01T15:00:00Z" })];

    // Act
    const tela = naTela(quests, [meta("meta", 2025, "completada", { em: "2025-11-05T15:00:00Z" })]);

    // Assert
    expect(tela?.completadas.map(({ titulo, dia }) => [titulo, dia])).toEqual([
      ["Concluir 3 jogos em 30 dias", "1º de fevereiro"],
      ["Assistir 24 filmes em 2025", "5 de novembro de 2025"],
      ["Concluir 3 jogos em 30 dias", "1º de março de 2025"],
    ]);
  });

  it("metasEQuestsNaTela_CompletadaPertoDaMeiaNoite_ODiaDoFusoDaConta", () => {
    // Arrange: 1h de 13 de dezembro em UTC ainda é dia 12 em São Paulo.
    const quests = [quest("q", "completada", { em: "2026-12-13T01:00:00Z" })];

    // Act + Assert
    expect(naTela(quests, [])?.completadas[0].dia).toBe("12 de dezembro");
  });

  it("metasEQuestsNaTela_MetaDeLivros_ComAsPaginasDoAnoDela", () => {
    // Act
    const tela = naTela([], [meta("livros", 2026, "ativa", { midia: "livro" })], new Map([[2026, 1830]]));

    // Assert
    expect(tela?.anos[0].metas[0].paginas).toBe("1.830 páginas lidas");
  });
});
