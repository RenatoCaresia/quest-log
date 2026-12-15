import { describe, expect, it } from "vitest";
import { barraDoNivel, planoDaComemoracao, trechosDoXp } from "./comemoracao";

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
    expect(plano).toEqual({ antes: 3700, depois: 4200, acao: 500, premios: [] });
  });

  it("planoDaComemoracao_ComTudo_QuestsMetasEConquistasNaOrdemCadaUmaComOSeuXp", () => {
    // Arrange: 500 do filme, 250 da quest, 1.500 da meta e 500 de cada conquista
    const mudanca = {
      antes: 0,
      depois: 3250,
      conquistas: ["missao-cumprida", "primeiro-passo"] as const,
      quests: [{ titulo: "Concluir 1 filme em 7 dias", xp: 250 }],
      metas: [{ titulo: "Assistir 6 filmes", xp: 1500 }],
    };

    // Act
    const plano = planoDaComemoracao({ ...mudanca, conquistas: [...mudanca.conquistas] });

    // Assert: as conquistas saem na ordem das regras, e não na que chegaram
    expect(plano?.acao).toBe(500);
    expect(plano?.premios).toEqual([
      { rotulo: "Quest completada", nome: "Concluir 1 filme em 7 dias", xp: 250, conquista: null },
      { rotulo: "Meta completada", nome: "Assistir 6 filmes", xp: 1500, conquista: null },
      { rotulo: "Conquista desbloqueada", nome: "Primeiro Passo", xp: 500, conquista: "primeiro-passo" },
      { rotulo: "Conquista desbloqueada", nome: "Missão Cumprida", xp: 500, conquista: "missao-cumprida" },
    ]);
  });

  it("planoDaComemoracao_SoUmaConquista_SemXpDaAcao", () => {
    // Act
    const plano = planoDaComemoracao({ antes: 1000, depois: 1500, conquistas: ["maratonista"] });

    // Assert
    expect(plano).toMatchObject({ acao: 0, premios: [{ nome: "Maratonista", xp: 500 }] });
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
