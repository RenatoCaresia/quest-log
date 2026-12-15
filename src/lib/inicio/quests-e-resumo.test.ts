import { describe, expect, it } from "vitest";
import type { NumerosDeQuemEntrou } from "@/lib/perfil/servidor";
import type { CartaoDaQuest } from "@/lib/quests/tela";
import type { AnoDasMetas, CartaoDaMeta } from "@/lib/quests/tela-das-metas";
import { questsNoInicio, resumoDoInicio } from "./quests-e-resumo";

// As quests e a faixa de resumo no Início, como no Gherkin: docs/features/ql-08-inicio-e-perfil.feature.
function quest(id: string, estado: CartaoDaQuest["estado"]): CartaoDaQuest {
  return {
    id,
    titulo: `Quest ${id}`,
    midia: "jogo",
    estado,
    selo: "Ativa",
    placar: "1 / 3",
    fracao: 1 / 3,
    prazo: "Faltam 29 dias", ate: "até 8 de janeiro de 2027",
    recompensa: "+3.000 XP",
    andamentoFalado: "ativa, 1 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa de 3.000 XP",
  };
}

function meta(id: string, estado: CartaoDaMeta["estado"], midia: CartaoDaMeta["midia"] = "livro"): CartaoDaMeta {
  return {
    id,
    midia,
    titulo: `Meta ${id}`,
    estado,
    selo: "Ativa",
    placar: "5 / 24",
    fracao: 5 / 24,
    prazo: "Faltam 21 dias", ate: "até 31 de dezembro",
    recompensa: "+18.000 XP",
    paginas: null,
    andamentoFalado: "ativa, 5 de 24, faltam 21 dias, até 31 de dezembro, recompensa de 18.000 XP",
  };
}

function ano(numero: number, metas: CartaoDaMeta[]): AnoDasMetas {
  return { ano: numero, titulo: `Metas anuais · ${numero}`, lugares: metas.map((uma) => ({ midia: uma.midia, meta: uma })) };
}

describe("questsNoInicio", () => {
  it("questsNoInicio_DuasQuestsEUmaMeta_AsQuestsNaOrdemDaTelaEAMetaDepois", () => {
    // Arrange
    const ativas = [quest("perto", "ativa"), quest("longe", "ativa")];
    const anos = [ano(2026, [meta("livros", "ativa")])];

    // Act
    const quests = questsNoInicio(ativas, anos, 2026);

    // Assert
    expect(quests.map((uma) => uma.id)).toEqual(["perto", "longe", "livros"]);
    expect(quests[0]).toEqual({
      id: "perto",
      titulo: "Quest perto",
      midia: "jogo",
      placar: "1 / 3",
      fracao: 1 / 3,
      prazo: "Faltam 29 dias", ate: "até 8 de janeiro de 2027",
      recompensa: "+3.000 XP",
      andamentoFalado: "ativa, 1 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa de 3.000 XP",
    });
  });

  it.each([
    ["ativa", ["quest"]],
    ["completada", []],
    ["falhou", []],
  ] as const)("questsNoInicio_Quest%s_SoAAtivaAparece", (estado, ids) => {
    // Act
    const quests = questsNoInicio([quest("quest", estado)], [], 2026);

    // Assert
    expect(quests.map((uma) => uma.id)).toEqual(ids);
  });

  it.each([
    ["ativa", ["meta"]],
    ["completada", []],
    ["falhou", []],
  ] as const)("questsNoInicio_Meta%s_SoAAtivaAparece", (estado, ids) => {
    // Act
    const quests = questsNoInicio([], [ano(2026, [meta("meta", estado)])], 2026);

    // Assert
    expect(quests.map((uma) => uma.id)).toEqual(ids);
  });

  it.each([
    [2025, []],
    [2026, ["meta"]],
    [2027, []],
  ])("questsNoInicio_MetaDe%i_SoADoAnoDeHojeAparece", (anoDaMeta, ids) => {
    // Act
    const quests = questsNoInicio([], [ano(anoDaMeta, [meta("meta", "ativa")])], 2026);

    // Assert
    expect(quests.map((uma) => uma.id)).toEqual(ids);
  });

  it("questsNoInicio_LugaresSemMeta_FicamDeFora", () => {
    // Arrange
    const anos: AnoDasMetas[] = [
      {
        ano: 2026,
        titulo: "Metas anuais · 2026",
        lugares: [
          { midia: "filme", meta: null, concluidos: 0, dica: "" },
          { midia: "livro", meta: meta("livros", "ativa") },
        ],
      },
    ];

    // Act
    const quests = questsNoInicio([], anos, 2026);

    // Assert
    expect(quests.map((uma) => uma.id)).toEqual(["livros"]);
  });

  it("questsNoInicio_NadaAtivo_ListaVazia", () => {
    // Act
    const quests = questsNoInicio([], [], 2026);

    // Assert
    expect(quests).toEqual([]);
  });
});

const zerada = { noBacklog: 0, concluidos: 0, concluidosNoAno: 0, media: null };

describe("resumoDoInicio", () => {
  it("resumoDoInicio_NumerosDoGherkin_OsQuatroNumerosComOAno", () => {
    // Arrange
    const numeros: Pick<NumerosDeQuemEntrou, "ano" | "midias" | "progresso"> = {
      ano: 2026,
      midias: {
        filme: { ...zerada, noBacklog: 20, concluidosNoAno: 6 },
        serie: { ...zerada, noBacklog: 8, concluidosNoAno: 1 },
        jogo: { ...zerada, noBacklog: 6, concluidosNoAno: 2 },
        livro: { ...zerada, noBacklog: 8, concluidosNoAno: 3 },
      },
      progresso: { noAno: { paginas: 1830, episodios: 64 }, desdeSempre: { paginas: 2400, episodios: 120 } },
    };

    // Act
    const resumo = resumoDoInicio(numeros);

    // Assert
    expect(resumo).toEqual([
      { numero: "42", legenda: "no backlog" },
      { numero: "12", legenda: "concluídos em 2026" },
      { numero: "1.830", legenda: "páginas lidas" },
      { numero: "64", legenda: "episódios vistos" },
    ]);
  });

  it.each([
    [0, ["concluídos em 2026", "páginas lidas", "episódios vistos"]],
    [1, ["concluído em 2026", "página lida", "episódio visto"]],
    [2, ["concluídos em 2026", "páginas lidas", "episódios vistos"]],
  ])("resumoDoInicio_%iNoAno_OSingularSoNoUm", (total, legendas) => {
    // Arrange
    const numeros = {
      ano: 2026,
      midias: { filme: { ...zerada, concluidosNoAno: total }, serie: zerada, jogo: zerada, livro: zerada },
      progresso: { noAno: { paginas: total, episodios: total }, desdeSempre: { paginas: total, episodios: total } },
    };

    // Act
    const resumo = resumoDoInicio(numeros);

    // Assert
    expect(resumo.slice(1).map((numero) => numero.legenda)).toEqual(legendas);
  });
});
