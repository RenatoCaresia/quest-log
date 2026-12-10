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
