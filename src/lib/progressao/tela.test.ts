import { describe, expect, it } from "vitest";
import type { EstadoDoItem } from "@/domain/progressao/xp";
import { avisoDeXp, frasesDoAviso, perguntaDeDesmarcar, somaDaAcao } from "./tela";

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
    expect(aviso).toEqual({ xp, nivel, recompensas: [] });
  });

  it("avisoDeXp_XpNaoMudou_SemAviso", () => {
    // Act: trocar a nota não muda o XP
    const aviso = avisoDeXp(1200, 1200);

    // Assert
    expect(aviso).toBeNull();
  });
});

// Critério "Completar uma quest" de
// docs/features/ql-07-quests-e-metas.feature: o número é o XP da ação, sem a recompensa da quest.
describe("avisoDeXp, com as side quests", () => {
  it("avisoDeXp_OTerceiroJogoCompletaAQuest_OXpDoJogoEAQuest", () => {
    // Act: 2.000 do jogo e 3.000 da quest "Concluir 3 jogos em 30 dias"
    const aviso = avisoDeXp(10000, 15000, [{ titulo: "Concluir 3 jogos em 30 dias", xp: 3000 }]);

    // Assert: o nível conta tudo, e não é o que este teste olha
    expect(aviso).toMatchObject({
      xp: "+2.000 XP",
      recompensas: [{ texto: "Quest completada: Concluir 3 jogos em 30 dias", xp: "+3.000 XP" }],
    });
  });

  it("avisoDeXp_UmaConclusaoCompletaDuasQuests_AsDuas", () => {
    // Act: Matrix completa "1 filme" (250) e "1 item" (250)
    const aviso = avisoDeXp(1000, 2000, [
      { titulo: "Concluir 1 filme em 7 dias", xp: 250 },
      { titulo: "Concluir 1 item em 7 dias", xp: 250 },
    ]);

    // Assert
    expect(aviso?.xp).toBe("+500 XP");
    expect(aviso?.recompensas.map((quest) => quest.texto)).toEqual([
      "Quest completada: Concluir 1 filme em 7 dias",
      "Quest completada: Concluir 1 item em 7 dias",
    ]);
  });

  // O cenário "Completar uma meta" de docs/features/ql-07-quests-e-metas.feature.
  it("avisoDeXp_OTrigesimoFilmeCompletaAMeta_OXpDoFilmeEAMeta", () => {
    // Act: 500 de Matrix e 7.500 da meta "Assistir 30 filmes"
    const aviso = avisoDeXp(20000, 28000, [], [{ titulo: "Assistir 30 filmes", xp: 7500 }]);

    // Assert
    expect(aviso).toMatchObject({ xp: "+500 XP", recompensas: [{ texto: "Meta completada: Assistir 30 filmes", xp: "+7.500 XP" }] });
  });

  it("avisoDeXp_UmaConclusaoCompletaAQuestEAMeta_AQuestAntesDaMeta", () => {
    // Act: 500 de Matrix, 250 da quest e 250 da meta
    const aviso = avisoDeXp(1000, 2000, [{ titulo: "Concluir 1 filme em 7 dias", xp: 250 }], [{ titulo: "Assistir 1 filme", xp: 250 }]);

    // Assert
    expect(aviso?.xp).toBe("+500 XP");
    expect(aviso?.recompensas).toEqual([
      { texto: "Quest completada: Concluir 1 filme em 7 dias", xp: "+250 XP" },
      { texto: "Meta completada: Assistir 1 filme", xp: "+250 XP" },
    ]);
  });
});

// O cenário "O leitor de tela" de docs/features/ql-06-conquistas.feature.
describe("avisoDeXp, com as conquistas", () => {
  it("avisoDeXp_AConclusaoCompletaUmaQuestEDescobreDuas_AsConquistasPorUltimo", () => {
    // Act: 500 do filme, 250 da quest, 1.000 e 500 das conquistas
    const aviso = avisoDeXp(
      1000,
      3250,
      [{ titulo: "Concluir 1 filme em 7 dias", xp: 250 }],
      [],
      [
        { nome: "Dois Faróis", raridade: "incomum", xp: 1000 },
        { nome: "Luz Acesa", raridade: "incomum", xp: 500 },
      ],
    );

    // Assert: a raridade vai escrita, porque a cor não se ouve
    expect(aviso).toEqual({
      xp: "+500 XP",
      nivel: "Você chegou ao nível 3",
      recompensas: [
        { texto: "Quest completada: Concluir 1 filme em 7 dias", xp: "+250 XP" },
        { texto: "Conquista desbloqueada: Dois Faróis, Incomum", xp: "+1.000 XP" },
        { texto: "Conquista desbloqueada: Luz Acesa, Incomum", xp: "+500 XP" },
      ],
    });
  });
});

describe("frasesDoAviso", () => {
  it.each<[string, Parameters<typeof frasesDoAviso>[0], string]>([
    ["SoOXp", { xp: "+200 XP", nivel: null, recompensas: [] }, "+200 XP"],
    [
      "XpNivelEQuest",
      { xp: "+500 XP", nivel: "Você chegou ao nível 2", recompensas: [{ texto: "Quest completada: Concluir 2 filmes em 7 dias", xp: "+500 XP" }] },
      "+500 XP, Você chegou ao nível 2, Quest completada: Concluir 2 filmes em 7 dias, +500 XP",
    ],
    [
      "SoAQuest_SemXpDaAcao",
      { xp: null, nivel: null, recompensas: [{ texto: "Quest completada: Concluir 2 filmes em 7 dias", xp: "+500 XP" }] },
      "Quest completada: Concluir 2 filmes em 7 dias, +500 XP",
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

// O cenário "A cena completa" de docs/features/ql-06-conquistas.feature: a telinha soma tudo uma vez só.
describe("somaDaAcao", () => {
  const conquista = (xp: number) => ({ id: String(xp), nome: "Dois Faróis", frase: "Um pisca. O outro responde.", raridade: "incomum" as const, xp, obras: [] });
  const quest = (xp: number) => ({ titulo: "Concluir 1 filme em 7 dias", xp });
  const meta = (xp: number) => ({ titulo: "Assistir 2 filmes", xp });

  it.each<[string, Parameters<typeof somaDaAcao>, ReturnType<typeof somaDaAcao>]>([
    ["OFilmeEAConquista", [{ antes: 115_000, depois: 120_500, descobertas: [conquista(5000)] }, "filme"], { parcelas: "500 do filme e 5.000 da conquista", total: "+5.500 XP" }],
    ["ANotaEAConquista", [{ antes: 0, depois: 1200, descobertas: [conquista(1000)] }, "nota"], { parcelas: "200 da nota e 1.000 da conquista", total: "+1.200 XP" }],
    ["DuasConquistas", [{ antes: 0, depois: 2000, descobertas: [conquista(1000), conquista(500)] }, "filme"], { parcelas: "500 do filme e 1.500 das conquistas", total: "+2.000 XP" }],
    [
      "ComUmaQuestEUmaMeta",
      [{ antes: 0, depois: 3250, quests: [quest(250)], metas: [meta(1500)], descobertas: [conquista(1000)] }, "filme"],
      { parcelas: "500 do filme, 250 da quest, 1.500 da meta e 1.000 da conquista", total: "+3.250 XP" },
    ],
    [
      "ComDuasQuestsEDuasMetas",
      [{ antes: 0, depois: 4500, quests: [quest(250), quest(250)], metas: [meta(1000), meta(1500)], descobertas: [conquista(1000)] }, "filme"],
      { parcelas: "500 do filme, 500 das quests, 2.500 das metas e 1.000 da conquista", total: "+4.500 XP" },
    ],
    ["SoAConquista_ONumeroJaEstaNela", [{ antes: 0, depois: 1000, descobertas: [conquista(1000)] }, "filme"], null],
  ])("somaDaAcao_%s", (_caso, [mudanca, deQue], esperada) => {
    // Act
    const soma = somaDaAcao(mudanca, deQue);

    // Assert
    expect(soma).toEqual(esperada);
  });
});
