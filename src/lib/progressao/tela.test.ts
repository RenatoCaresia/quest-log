import { describe, expect, it } from "vitest";
import type { Conquista } from "@/domain/conquistas/conquistas";
import type { EstadoDoItem } from "@/domain/progressao/xp";
import { avisoDeXp, frasesDoAviso, perguntaDeDesmarcar } from "./tela";

// Critérios em docs/features/ql-05-xp-e-niveis.feature ("Subir de nível ao concluir" e
// "Voltar de nível ao desmarcar"). O sinal de menos é o U+2212, e não o hífen.
describe("avisoDeXp", () => {
  it.each([
    [499, 999, "+500 XP", null],
    [500, 1000, "+500 XP", "Você chegou ao nível 2"],
    [501, 1001, "+500 XP", "Você chegou ao nível 2"],
    [2500, 3000, "+500 XP", "Você chegou ao nível 3"],
    [0, 2000, "+2.000 XP", "Você chegou ao nível 2"],
    [800, 1000, "+200 XP", "Você chegou ao nível 2"],
    [1100, 600, "−500 XP", "Você voltou ao nível 1"],
    [1700, 1000, "−700 XP", null],
    [3000, 800, "−2.200 XP", "Você voltou ao nível 1"],
  ])("avisoDeXp_De%iPara%i_%s", (antes, depois, xp, nivel) => {
    // Act
    const aviso = avisoDeXp(antes, depois);

    // Assert
    expect(aviso).toEqual({ xp, nivel, quests: [], conquistas: [] });
  });

  it("avisoDeXp_XpNaoMudou_SemAviso", () => {
    // Act: trocar a nota não muda o XP
    const aviso = avisoDeXp(1200, 1200);

    // Assert
    expect(aviso).toBeNull();
  });

  // Critérios "Desbloquear ao concluir" e "Duas conquistas no mesmo aviso" de
  // docs/features/ql-06-conquistas.feature: o número é o XP da ação, e o nível conta tudo.
  it.each<[string, number, number, Conquista[], string | null, string | null, Conquista[]]>([
    ["MatrixComOPrimeiroPasso", 0, 1000, ["primeiro-passo"], "+500 XP", "Você chegou ao nível 2", ["primeiro-passo"]],
    ["AbandonarComODesapego", 600, 1100, ["desapego"], null, "Você chegou ao nível 2", ["desapego"]],
    ["DuasNaOrdemDasRegras", 4500, 6000, ["cinefilo-1", "maratonista"], "+500 XP", "Você chegou ao nível 4", ["maratonista", "cinefilo-1"]],
    ["NotaComOCritico", 1500, 2200, ["critico"], "+200 XP", null, ["critico"]],
  ])("avisoDeXp_%s_OXpDaAcaoEAsConquistas", (_caso, antes, depois, desbloqueadas, xp, nivel, conquistas) => {
    // Act
    const aviso = avisoDeXp(antes, depois, desbloqueadas);

    // Assert
    expect(aviso).toEqual({ xp, nivel, quests: [], conquistas });
  });
});

// Critérios "Completar uma quest" e "A primeira quest completada desbloqueia a Missão Cumprida" de
// docs/features/ql-07-quests-e-metas.feature: o número é o XP da ação, sem a recompensa da quest.
describe("avisoDeXp, com as side quests", () => {
  it("avisoDeXp_OTerceiroJogoCompletaAQuest_OXpDoJogoEAQuest", () => {
    // Act: 2.000 do jogo e 3.000 da quest "Concluir 3 jogos em 30 dias"
    const aviso = avisoDeXp(10000, 15000, [], [{ titulo: "Concluir 3 jogos em 30 dias", xp: 3000 }]);

    // Assert: o nível conta tudo, e não é o que este teste olha
    expect(aviso).toMatchObject({
      xp: "+2.000 XP",
      quests: [{ texto: "Quest completada: Concluir 3 jogos em 30 dias", xp: "+3.000 XP" }],
      conquistas: [],
    });
  });

  it("avisoDeXp_APrimeiraQuest_AQuestEAMissaoCumprida", () => {
    // Act: 500 de Duna, 500 da quest "Concluir 2 filmes em 7 dias" e 500 da Missão Cumprida
    const aviso = avisoDeXp(3500, 5000, ["missao-cumprida"], [{ titulo: "Concluir 2 filmes em 7 dias", xp: 500 }]);

    // Assert
    expect(aviso).toEqual({
      xp: "+500 XP",
      nivel: null,
      quests: [{ texto: "Quest completada: Concluir 2 filmes em 7 dias", xp: "+500 XP" }],
      conquistas: ["missao-cumprida"],
    });
  });

  it("avisoDeXp_UmaConclusaoCompletaDuasQuests_AsDuas", () => {
    // Act: Matrix completa "1 filme" (250) e "1 item" (250)
    const aviso = avisoDeXp(1000, 2000, [], [
      { titulo: "Concluir 1 filme em 7 dias", xp: 250 },
      { titulo: "Concluir 1 item em 7 dias", xp: 250 },
    ]);

    // Assert
    expect(aviso?.xp).toBe("+500 XP");
    expect(aviso?.quests.map((quest) => quest.texto)).toEqual([
      "Quest completada: Concluir 1 filme em 7 dias",
      "Quest completada: Concluir 1 item em 7 dias",
    ]);
  });

  // O cenário "Completar uma meta" de docs/features/ql-07-quests-e-metas.feature.
  it("avisoDeXp_OTrigesimoFilmeCompletaAMeta_OXpDoFilmeEAMeta", () => {
    // Act: 500 de Matrix e 7.500 da meta "Assistir 30 filmes"
    const aviso = avisoDeXp(20000, 28000, [], [], [{ titulo: "Assistir 30 filmes", xp: 7500 }]);

    // Assert
    expect(aviso).toMatchObject({ xp: "+500 XP", quests: [{ texto: "Meta completada: Assistir 30 filmes", xp: "+7.500 XP" }] });
  });

  it("avisoDeXp_UmaConclusaoCompletaAQuestEAMeta_AQuestAntesDaMeta", () => {
    // Act: 500 de Matrix, 250 da quest e 250 da meta
    const aviso = avisoDeXp(1000, 2000, [], [{ titulo: "Concluir 1 filme em 7 dias", xp: 250 }], [{ titulo: "Assistir 1 filme", xp: 250 }]);

    // Assert
    expect(aviso?.xp).toBe("+500 XP");
    expect(aviso?.quests).toEqual([
      { texto: "Quest completada: Concluir 1 filme em 7 dias", xp: "+250 XP" },
      { texto: "Meta completada: Assistir 1 filme", xp: "+250 XP" },
    ]);
  });
});

describe("frasesDoAviso", () => {
  it.each<[string, Parameters<typeof frasesDoAviso>[0], string]>([
    ["SoOXp", { xp: "+200 XP", nivel: null, quests: [], conquistas: [] }, "+200 XP"],
    [
      "XpNivelEConquista",
      { xp: "+500 XP", nivel: "Você chegou ao nível 2", quests: [], conquistas: ["primeiro-passo"] },
      "+500 XP, Você chegou ao nível 2, Conquista desbloqueada: Primeiro Passo, +500 XP",
    ],
    [
      "DuasConquistasSemXpDaAcao",
      { xp: null, nivel: null, quests: [], conquistas: ["maratonista", "cinefilo-1"] },
      "Conquista desbloqueada: Maratonista, +500 XP, Conquista desbloqueada: Cinéfilo I, +500 XP",
    ],
    [
      "XpQuestEConquista",
      {
        xp: "+500 XP",
        nivel: null,
        quests: [{ texto: "Quest completada: Concluir 2 filmes em 7 dias", xp: "+500 XP" }],
        conquistas: ["missao-cumprida"],
      },
      "+500 XP, Quest completada: Concluir 2 filmes em 7 dias, +500 XP, Conquista desbloqueada: Missão Cumprida, +500 XP",
    ],
  ])("frasesDoAviso_%s_UmaFraseSoParaOLeitorDeTela", (_caso, aviso, esperada) => {
    // Act
    const frase = frasesDoAviso(aviso);

    // Assert
    expect(frase).toBe(esperada);
  });
});

// Critérios em docs/features/ql-05-xp-e-niveis.feature ("A confirmação diz quanto XP sai").
// A nota é guardada de 1 a 10: 8 são 4 estrelas.
describe("perguntaDeDesmarcar", () => {
  it.each<[EstadoDoItem["midia"], number | null, string]>([
    ["filme", null, "Desmarcar a conclusão tira 500 XP."],
    ["filme", 8, "Desmarcar a conclusão tira 700 XP."],
    ["serie", null, "Desmarcar a conclusão tira 1.500 XP."],
    ["livro", 1, "Desmarcar a conclusão tira 1.700 XP."],
    ["jogo", 10, "Desmarcar a conclusão tira 2.200 XP."],
  ])("perguntaDeDesmarcar_%sComNota%s_%s", (midia, nota, esperada) => {
    // Act
    const pergunta = perguntaDeDesmarcar({ midia, status: "concluido", nota });

    // Assert
    expect(pergunta).toBe(esperada);
  });
});

// O Esquema "A pergunta de desmarcar conta o XP das quests que seriam desfeitas" de
// docs/features/ql-07-quests-e-metas.feature (decidido em 10/12/2026).
describe("perguntaDeDesmarcar, com as side quests", () => {
  it.each<[string, EstadoDoItem, { titulo: string; xp: number }[], string]>([
    ["NenhumaQuest", { midia: "filme", status: "concluido", nota: null }, [], "Desmarcar a conclusão tira 500 XP."],
    [
      "UmaQuest",
      { midia: "filme", status: "concluido", nota: null },
      [{ titulo: "Concluir 2 filmes em 7 dias", xp: 500 }],
      "Desmarcar a conclusão tira 1.000 XP: 500 do filme e 500 da quest \"Concluir 2 filmes em 7 dias\".",
    ],
    [
      "DuasQuests",
      { midia: "filme", status: "concluido", nota: null },
      [
        { titulo: "Concluir 1 filme em 7 dias", xp: 250 },
        { titulo: "Concluir 1 item em 7 dias", xp: 250 },
      ],
      "Desmarcar a conclusão tira 1.000 XP: 500 do filme e 500 de 2 quests.",
    ],
    [
      "SerieComNota",
      { midia: "serie", status: "concluido", nota: 8 },
      [{ titulo: "Concluir 1 série em 30 dias", xp: 750 }],
      "Desmarcar a conclusão tira 2.450 XP: 1.700 da série e 750 da quest \"Concluir 1 série em 30 dias\".",
    ],
    [
      "Livro",
      { midia: "livro", status: "concluido", nota: null },
      [{ titulo: "Concluir 2 livros em 14 dias", xp: 1500 }],
      "Desmarcar a conclusão tira 3.000 XP: 1.500 do livro e 1.500 da quest \"Concluir 2 livros em 14 dias\".",
    ],
    [
      "Jogo",
      { midia: "jogo", status: "concluido", nota: null },
      [{ titulo: "Concluir 3 jogos em 30 dias", xp: 3000 }],
      "Desmarcar a conclusão tira 5.000 XP: 2.000 do jogo e 3.000 da quest \"Concluir 3 jogos em 30 dias\".",
    ],
  ])("perguntaDeDesmarcar_%s_OXpQueSai", (_caso, item, quests, esperada) => {
    // Act
    const pergunta = perguntaDeDesmarcar(item, quests);

    // Assert
    expect(pergunta).toBe(esperada);
  });
});

// O mesmo Esquema, com a meta do ano (decidido em 11/12/2026).
describe("perguntaDeDesmarcar, com a meta", () => {
  const MATRIX: EstadoDoItem = { midia: "filme", status: "concluido", nota: null };
  it.each<[string, EstadoDoItem, { titulo: string; xp: number }[], { titulo: string; xp: number } | null, string]>([
    ["SoAMeta", MATRIX, [], { titulo: "Assistir 30 filmes", xp: 7500 }, 'Desmarcar a conclusão tira 8.000 XP: 500 do filme e 7.500 da meta "Assistir 30 filmes".'],
    [
      "AQuestEAMeta",
      MATRIX,
      [{ titulo: "Concluir 1 filme em 7 dias", xp: 250 }],
      { titulo: "Assistir 30 filmes", xp: 7500 },
      'Desmarcar a conclusão tira 8.250 XP: 500 do filme, 250 da quest "Concluir 1 filme em 7 dias" e 7.500 da meta "Assistir 30 filmes".',
    ],
    [
      "DuasQuestsEAMeta",
      MATRIX,
      [
        { titulo: "Concluir 1 filme em 7 dias", xp: 250 },
        { titulo: "Concluir 1 item em 7 dias", xp: 250 },
      ],
      { titulo: "Assistir 30 filmes", xp: 7500 },
      'Desmarcar a conclusão tira 8.500 XP: 500 do filme, 500 de 2 quests e 7.500 da meta "Assistir 30 filmes".',
    ],
    ["MetaEm31De30_SemMeta", MATRIX, [], null, "Desmarcar a conclusão tira 500 XP."],
    [
      "LivroComNota",
      { midia: "livro", status: "concluido", nota: 8 },
      [],
      { titulo: "Ler 24 livros", xp: 18000 },
      'Desmarcar a conclusão tira 19.700 XP: 1.700 do livro e 18.000 da meta "Ler 24 livros".',
    ],
  ])("perguntaDeDesmarcar_%s_OXpQueSai", (_caso, item, quests, meta, esperada) => {
    // Act
    const pergunta = perguntaDeDesmarcar(item, quests, meta);

    // Assert
    expect(pergunta).toBe(esperada);
  });
});
