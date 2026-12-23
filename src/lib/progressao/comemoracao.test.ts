import { describe, expect, it } from "vitest";
import type { MudancaDeXp } from "./servidor";
import { barraDoNivel, deuMaisQueOXpDoTitulo, juntarAsMudancas, planoDaComemoracao, trechosDoXp } from "./comemoracao";
import { premioDeTeste } from "@/lib/quests/premio-de-teste";

// Critérios em docs/features/ql-04-concluir-e-avaliar.feature (a comemoração). Os níveis começam em
// 0, 1.000, 3.000, 6.000 e 10.000 XP (docs/regras-do-jogo.md).
describe("planoDaComemoracao", () => {
  it.each([
    ["igual", 500],
    ["menor", 499],
  ])("planoDaComemoracao_XpDepois%s_NadaAComemorar", (_cenario, depois) => {
    // Act
    const plano = planoDaComemoracao({ antes: 500, depois });

    // Assert
    expect(plano).toBeNull();
  });

  it("planoDaComemoracao_SoConcluir_OXpTodoEhDaAcao", () => {
    // Act
    const plano = planoDaComemoracao({ antes: 3700, depois: 4200 });

    // Assert
    expect(plano).toEqual({ antes: 3700, depois: 4200, acao: 500, premios: [], descobertas: [] });
  });

  // O cenário "As quests e as metas vêm antes" de docs/features/ql-06-conquistas.feature.
  it("planoDaComemoracao_ComConquista_OXpDelaForaDaAcaoEDosPremios", () => {
    // Arrange: 500 do filme, 250 da quest e 1.000 da conquista
    const farois = { id: "a", nome: "Dois Faróis", frase: "Um pisca. O outro responde.", raridade: "incomum" as const, xp: 1000, obras: [] };

    // Act
    const plano = planoDaComemoracao({ antes: 0, depois: 1750, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 250 })], descobertas: [farois] });

    // Assert
    expect(plano).toMatchObject({ acao: 500, premios: [{ xp: 250 }], descobertas: [farois] });
  });

  it("planoDaComemoracao_ComTudo_QuestsEMetasNaOrdemCadaUmaComOSeuXp", () => {
    // Arrange: 500 do filme, 250 da quest e 1.500 da meta
    const mudanca = {
      antes: 0,
      depois: 2250,
      quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 250 })],
      metas: [premioDeTeste({ titulo: "Assistir 6 filmes", xp: 1500, ano: 2026 })],
    };

    // Act
    const plano = planoDaComemoracao(mudanca);

    // Assert
    expect(plano?.acao).toBe(500);
    expect(plano?.premios).toEqual([
      { ...mudanca.quests[0], tipo: "quest", rotulo: "Quest completada" },
      { ...mudanca.metas[0], tipo: "meta", rotulo: "Meta completada" },
    ]);
  });

  it("planoDaComemoracao_SoOPremio_SemXpDaAcao", () => {
    // Act
    const plano = planoDaComemoracao({ antes: 1000, depois: 1500, quests: [premioDeTeste({ titulo: "Concluir 1 filme em 7 dias", xp: 500 })] });

    // Assert
    expect(plano).toMatchObject({ acao: 0, premios: [{ titulo: "Concluir 1 filme em 7 dias", xp: 500 }] });
  });
});

describe("trechosDoXp", () => {
  it.each([
    ["DentroDoNivel", 3000, 5999, [{ nivel: 3, de: 3000, ate: 5999, sobe: false }]],
    ["AteOLimiteExato", 5500, 6000, [{ nivel: 3, de: 5500, ate: 6000, sobe: true }]],
    [
      "UmAcimaDoLimite",
      5500,
      6001,
      [
        { nivel: 3, de: 5500, ate: 6000, sobe: true },
        { nivel: 4, de: 6000, ate: 6001, sobe: false },
      ],
    ],
    [
      "DoisNiveis",
      0,
      3500,
      [
        { nivel: 1, de: 0, ate: 1000, sobe: true },
        { nivel: 2, de: 1000, ate: 3000, sobe: true },
        { nivel: 3, de: 3000, ate: 3500, sobe: false },
      ],
    ],
    ["Parado", 3000, 3000, []],
  ])("trechosDoXp_%s_UmTrechoPorNivel", (_cenario, de, ate, esperado) => {
    // Act
    const trechos = trechosDoXp(de, ate);

    // Assert
    expect(trechos).toEqual(esperado);
  });
});

describe("barraDoNivel", () => {
  it.each([
    ["NoComecoDoNivel", 3, 3000, 3000, { tinha: 0, agora: 0, falta: 3000 }],
    ["NoMeio", 3, 3750, 4500, { tinha: 0.25, agora: 0.5, falta: 1500 }],
    ["UmAntesDoFim", 3, 3000, 5999, { tinha: 0, agora: 2999 / 3000, falta: 1 }],
    ["CheiaAntesDeSubir", 3, 4500, 6000, { tinha: 0.5, agora: 1, falta: 0 }],
    ["NoNivelNovo_OQueTinhaFicouNoAnterior", 4, 4500, 7000, { tinha: 0, agora: 0.25, falta: 3000 }],
  ])("barraDoNivel_%s", (_cenario, nivel, antes, agora, esperado) => {
    // Act
    const barra = barraDoNivel(nivel, antes, agora);

    // Assert
    expect(barra).toEqual(esperado);
  });
});

// O cenário "O último episódio conclui a série e descobre" de docs/features/ql-06-conquistas.feature:
// o episódio e a conclusão são duas gravações, e a ficha mostra uma cena só.
describe("juntarAsMudancas", () => {
  const conquista = (nome: string, xp: number) => ({ id: nome, nome, frase: "Uma frase.", raridade: "rara" as const, xp, obras: [] });

  it("juntarAsMudancas_OEpisodioDescobreEASerieConclui_UmaCenaSo", () => {
    // Arrange: 1.500 da conquista e, depois, 1.500 da série e 500 de uma quest
    const doEpisodio: MudancaDeXp = { antes: 800, depois: 2300, quests: [], metas: [], descobertas: [conquista("Três Portas", 1500)], itens: ["avatar:fita"] };
    const daSerie: MudancaDeXp = { antes: 2300, depois: 4300, quests: [premioDeTeste({ titulo: "Concluir 1 série", xp: 500 })], metas: [], descobertas: [], itens: ["moldura:pelicula"] };

    // Act
    const juntas = juntarAsMudancas(doEpisodio, daSerie);

    // Assert
    expect(juntas).toEqual({ antes: 800, depois: 4300, quests: daSerie.quests, metas: [], descobertas: doEpisodio.descobertas, itens: ["avatar:fita", "moldura:pelicula"] });
    expect(planoDaComemoracao(juntas!)?.acao).toBe(1500);
  });

  it("juntarAsMudancas_AsDuasDescobrem_AQueValeMaisConduz", () => {
    // Act
    const juntas = juntarAsMudancas(
      { antes: 0, depois: 1500, descobertas: [conquista("Três Portas", 1500)] },
      { antes: 1500, depois: 8000, descobertas: [conquista("O Último Farol", 5000)] },
    );

    // Assert
    expect(juntas?.descobertas?.map(({ nome }) => nome)).toEqual(["O Último Farol", "Três Portas"]);
  });

  it("juntarAsMudancas_OutraAbaGanhouNoMeio_SoOXpDestaAcao", () => {
    // Arrange: entre as duas gravações, 2.000 XP de outra aba
    const doEpisodio: MudancaDeXp = { antes: 0, depois: 1500, descobertas: [conquista("Três Portas", 1500)] };
    const daSerie: MudancaDeXp = { antes: 3500, depois: 5000 };

    // Act
    const juntas = juntarAsMudancas(doEpisodio, daSerie);

    // Assert: a barra para no total de verdade, e o ganho é só o daqui: 1.500 + 1.500
    expect(juntas).toMatchObject({ antes: 2000, depois: 5000 });
  });

  it.each<[string, MudancaDeXp | undefined]>([
    ["OEpisodioNaoDeuXp", { antes: 800, depois: 800, quests: [], metas: [], descobertas: [] }],
    ["OEpisodioNaoFoiMedido", undefined],
  ])("juntarAsMudancas_%s_SoAConclusao", (_cenario, doEpisodio) => {
    // Arrange
    const daSerie: MudancaDeXp = { antes: 800, depois: 2300 };

    // Act e Assert
    expect(juntarAsMudancas(doEpisodio, daSerie)).toBe(daSerie);
  });

  it("juntarAsMudancas_AConclusaoNaoFoiMedida_FicaOQueOEpisodioDeu", () => {
    // Arrange
    const doEpisodio: MudancaDeXp = { antes: 0, depois: 1500, descobertas: [conquista("Três Portas", 1500)] };

    // Act e Assert
    expect(juntarAsMudancas(doEpisodio, undefined)).toBe(doEpisodio);
  });
});

// "O aviso ou a comemoração" (docs/features/ql-03-adicionar.feature). O nível 3 começa em 3.000 XP.
describe("deuMaisQueOXpDoTitulo", () => {
  const quest = premioDeTeste({ titulo: "Concluir 1 jogo em 7 dias", xp: 250 });
  const meta = premioDeTeste({ titulo: "Zerar 1 jogo", xp: 250 });
  const conquista = { id: "a", nome: "Dois Faróis", frase: "Um pisca. O outro responde.", raridade: "incomum" as const, xp: 1000, obras: [] };

  it.each<[string, MudancaDeXp, boolean]>([
    ["SemXp", { antes: 1000, depois: 1000 }, false],
    ["PerdeXpEBaixaDeNivel", { antes: 1000, depois: 999 }, false],
    ["ParaUmXpAntesDoNivel", { antes: 1000, depois: 2999 }, false],
    ["ChegaBemNoNivel", { antes: 1000, depois: 3000 }, true],
    ["ComQuest", { antes: 1000, depois: 1750, quests: [quest] }, true],
    ["ComMeta", { antes: 1000, depois: 1750, metas: [meta] }, true],
    ["ComItemDoPerfil", { antes: 1000, depois: 1500, itens: ["moldura:pelicula"] }, true],
    ["SemItemDoPerfil", { antes: 1000, depois: 1500, itens: [] }, false],
    ["ComConquista", { antes: 1000, depois: 2500, descobertas: [conquista] }, true],
  ])("deuMaisQueOXpDoTitulo_%s", (_cenario, mudanca, esperado) => {
    // Act
    const deu = deuMaisQueOXpDoTitulo(mudanca);

    // Assert
    expect(deu).toBe(esperado);
  });
});
