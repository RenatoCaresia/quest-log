import { describe, expect, it } from "vitest";
import { lerResultado, type ResultadoDaAcao } from "./resultado";

// O que o banco devolve de cada gravação (supabase/migrations/20261216130000_resultado_da_acao.sql).
// Critérios em docs/features/ql-06-conquistas.feature, "O XP é só o desta ação". Tudo inventado.
const FAROIS = {
  id: "5f1c",
  nome: "Dois Faróis",
  frase: "Um pisca. O outro responde.",
  raridade: "incomum" as const,
  xp: 1000,
  obras: [
    { id: "tmdb-filme-990000001", midia: "filme" as const, titulo: "Farol de Zinco" },
    { id: "tmdb-filme-990000003", midia: "filme" as const, titulo: "Farol de Sal" },
  ],
};

describe("lerResultado", () => {
  it("lerResultado_ComTudo_CadaRecompensaComOSeuXp", () => {
    // Arrange: 500 do filme, 500 da meta, 250 da quest e 1.000 da conquista
    const resultado: ResultadoDaAcao = {
      antes: 500,
      depois: 2750,
      eventos: [
        { motivo: "conclusao", xp: 500, origem: "tmdb-filme-990000003" },
        { motivo: "meta", xp: 500, origem: "meta-1" },
        { motivo: "quest", xp: 250, origem: "quest-1" },
        { motivo: "descoberta", xp: 1000, origem: "5f1c" },
      ],
      descobertas: [FAROIS],
      itens: ["moldura:pelicula"],
    };

    // Act
    const lido = lerResultado(resultado);

    // Assert: as obras sem o id da fonte, que a tela não usa
    expect(lido).toEqual({
      antes: 500,
      depois: 2750,
      quests: new Map([["quest-1", 250]]),
      metas: new Map([["meta-1", 500]]),
      descobertas: [{ ...FAROIS, obras: [{ midia: "filme", titulo: "Farol de Zinco" }, { midia: "filme", titulo: "Farol de Sal" }] }],
      itens: ["moldura:pelicula"],
    });
  });

  it("lerResultado_UmaTemporada_ATemporadaVaiComAObra", () => {
    // Arrange
    const obras = [
      { id: "tmdb-serie-990000001", midia: "serie" as const, titulo: "Ilha de Vidro", temporada: 2 },
      { id: "ol-OL990000004W", midia: "livro" as const, titulo: "Vidro" },
    ];

    // Act
    const { descobertas } = lerResultado({ antes: 0, depois: 1000, eventos: [], descobertas: [{ ...FAROIS, obras }] });

    // Assert
    expect(descobertas[0].obras).toEqual([{ midia: "serie", titulo: "Ilha de Vidro", temporada: 2 }, { midia: "livro", titulo: "Vidro" }]);
  });

  it.each<[string, ResultadoDaAcao["eventos"]]>([
    ["DesfazUmaQuest", [{ motivo: "quest", xp: -250, origem: "quest-1" }]],
    ["DesfazERefazNaMesmaAcao", [{ motivo: "quest", xp: -250, origem: "quest-1" }, { motivo: "quest", xp: 250, origem: "quest-1" }]],
    ["SoOXpDoItem", [{ motivo: "conclusao", xp: 500, origem: "tmdb-filme-990000003" }]],
    ["NadaMudou", []],
  ])("lerResultado_%s_NenhumaRecompensa", (_cenario, eventos) => {
    // Act
    const { quests, metas, descobertas } = lerResultado({ antes: 500, depois: 500, eventos, descobertas: [] });

    // Assert
    expect([quests.size, metas.size, descobertas]).toEqual([0, 0, []]);
  });
});
