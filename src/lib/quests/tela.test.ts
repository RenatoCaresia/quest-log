import { describe, expect, it } from "vitest";
import type { AndamentoDaQuest, NovaSideQuest } from "@/domain/quests/side-quests";
import {
  cabecalhoDasQuests,
  explicacaoDaRecompensa,
  fimDaNovaQuest,
  MENSAGEM_DO_PROBLEMA,
  questsNaTela,
  recompensaDaNovaQuestNaTela,
  textoDaQuestCompletada,
  tituloDaQuest,
  type QuestDeQuemEntrou,
} from "./tela";

// Critérios em docs/features/ql-07-quests-e-metas.feature. Hoje é 10 de dezembro de 2026, em São Paulo.
const HOJE = { agora: new Date("2026-12-10T15:00:00Z"), fuso: "America/Sao_Paulo" };

function quest(
  id: string,
  nova: NovaSideQuest,
  terminaEm: string,
  andamento: Partial<AndamentoDaQuest> & Pick<AndamentoDaQuest, "estado">,
): QuestDeQuemEntrou {
  return {
    id,
    ...nova,
    terminaEm,
    andamento: { placar: { atual: 0, meta: nova.quantidade }, completadaEm: null, recompensa: null, ...andamento },
  };
}

// "Concluir 3 jogos em 30 dias", criada hoje: vai até 8 de janeiro de 2027, às 23:59.
const TRES_JOGOS = quest("jogos", { midia: "jogo", quantidade: 3, dias: 30 }, "2027-01-09T03:00:00Z", {
  estado: "ativa",
  placar: { atual: 1, meta: 3 },
  recompensa: 3000,
});

describe("tituloDaQuest", () => {
  it.each<[NovaSideQuest, string]>([
    [{ midia: "jogo", quantidade: 3, dias: 30 }, "Concluir 3 jogos em 30 dias"],
    [{ midia: "filme", quantidade: 1, dias: 1 }, "Concluir 1 filme em 1 dia"],
    [{ midia: "serie", quantidade: 1, dias: 7 }, "Concluir 1 série em 7 dias"],
    [{ midia: "serie", quantidade: 2, dias: 7 }, "Concluir 2 séries em 7 dias"],
    [{ midia: "livro", quantidade: 2, dias: 14 }, "Concluir 2 livros em 14 dias"],
    [{ midia: null, quantidade: 3, dias: 30 }, "Concluir 3 itens em 30 dias"],
    [{ midia: null, quantidade: 1, dias: 2 }, "Concluir 1 item em 2 dias"],
  ])("tituloDaQuest_%o_%s", (nova, esperado) => {
    // Act
    const titulo = tituloDaQuest(nova);

    // Assert
    expect(titulo).toBe(esperado);
  });
});

describe("cabecalhoDasQuests", () => {
  it.each([
    [0, "Side quests · 0 de 3 ativas"],
    [3, "Side quests · 3 de 3 ativas"],
    // Uma quest desfeita volta a ficar ativa, mesmo acima do limite.
    [4, "Side quests · 4 de 3 ativas"],
  ])("cabecalhoDasQuests_%iAtivas_%s", (ativas, esperado) => {
    // Act
    const cabecalho = cabecalhoDasQuests(ativas);

    // Assert
    expect(cabecalho).toBe(esperado);
  });
});

describe("questsNaTela, cada quest", () => {
  it("questsNaTela_Ativa_OLeitorDeTelaOuveOAndamento", () => {
    // Act
    const { ativas } = questsNaTela([TRES_JOGOS], HOJE);

    // Assert
    expect(ativas[0]).toEqual({
      id: "jogos",
      titulo: "Concluir 3 jogos em 30 dias",
      midia: "jogo",
      estado: "ativa",
      selo: "Ativa",
      placar: "1 / 3",
      fracao: 1 / 3,
      prazo: "Faltam 29 dias",
      ate: "até 8 de janeiro de 2027",
      recompensa: "+3.000 XP",
      andamentoFalado: "ativa, 1 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa de 3.000 XP",
    });
  });

  it.each([
    ["TerminaHoje", "2026-12-11T03:00:00Z", "Termina hoje", "às 23:59", "termina hoje, às 23:59"],
    ["TerminaAmanha", "2026-12-12T03:00:00Z", "Falta 1 dia", "até 11 de dezembro", "falta 1 dia, até 11 de dezembro"],
    ["TerminaEmDoisDias", "2026-12-13T03:00:00Z", "Faltam 2 dias", "até 12 de dezembro", "faltam 2 dias, até 12 de dezembro"],
  ])("questsNaTela_%s_OPrazo", (_caso, terminaEm, prazo, ate, falado) => {
    // Arrange
    const umFilme = quest("filme", { midia: "filme", quantidade: 1, dias: 1 }, terminaEm, { estado: "ativa", recompensa: 250 });

    // Act
    const [cartao] = questsNaTela([umFilme], HOJE).ativas;

    // Assert
    expect(cartao).toMatchObject({ prazo, ate });
    expect(cartao.andamentoFalado).toBe(`ativa, 0 de 1, ${falado}, recompensa de 250 XP`);
  });

  it("questsNaTela_AtivaDeQualquerMidia_RecompensaACalcular", () => {
    // Arrange
    const tresItens = quest("itens", { midia: null, quantidade: 3, dias: 30 }, "2027-01-09T03:00:00Z", { estado: "ativa" });

    // Act
    const [cartao] = questsNaTela([tresItens], HOJE).ativas;

    // Assert
    expect(cartao.recompensa).toBe("Recompensa a calcular");
    expect(cartao.andamentoFalado).toBe("ativa, 0 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa a calcular");
  });

  it("questsNaTela_Completada_ADataEOXpRecebido", () => {
    // Arrange
    const completada = quest("jogos", { midia: "jogo", quantidade: 3, dias: 30 }, "2027-01-09T03:00:00Z", {
      estado: "completada",
      placar: { atual: 3, meta: 3 },
      completadaEm: "2026-12-10T14:00:00Z",
      recompensa: 3000,
    });

    // Act
    const [cartao] = questsNaTela([completada], HOJE).terminadas;

    // Assert
    expect(cartao).toMatchObject({
      estado: "completada",
      selo: "Completada",
      placar: "3 / 3",
      fracao: 1,
      prazo: "Completada em 10 de dezembro",
      recompensa: "+3.000 XP recebidos",
      andamentoFalado: "completada, 3 de 3, em 10 de dezembro, 3.000 XP recebidos",
    });
  });

  it("questsNaTela_CompletadaPoucoAntesDaMeiaNoite_ODiaNoFuso", () => {
    // Arrange: 23:59 de 9 de dezembro em São Paulo já é 10 de dezembro em UTC
    const completada = quest("filme", { midia: "filme", quantidade: 1, dias: 7 }, "2026-12-15T03:00:00Z", {
      estado: "completada",
      placar: { atual: 1, meta: 1 },
      completadaEm: "2026-12-10T02:59:00Z",
      recompensa: 250,
    });

    // Act
    const [cartao] = questsNaTela([completada], HOJE).terminadas;

    // Assert
    expect(cartao.prazo).toBe("Completada em 9 de dezembro");
  });

  it("questsNaTela_Falhou_TerminouSemPerderXp", () => {
    // Arrange: "Concluir 2 livros em 14 dias", que terminou ontem com 1 / 2
    const falhou = quest("livros", { midia: "livro", quantidade: 2, dias: 14 }, "2026-12-10T03:00:00Z", {
      estado: "falhou",
      placar: { atual: 1, meta: 2 },
      recompensa: 1500,
    });

    // Act
    const [cartao] = questsNaTela([falhou], HOJE).terminadas;

    // Assert
    expect(cartao).toMatchObject({
      estado: "falhou",
      selo: "Falhou",
      placar: "1 / 2",
      fracao: 0.5,
      prazo: "Terminou em 9 de dezembro · você não perdeu XP",
      recompensa: "Sem recompensa",
      andamentoFalado: "falhou, 1 de 2, terminou em 9 de dezembro, você não perdeu XP, sem recompensa",
    });
  });
});

describe("questsNaTela, a ordem", () => {
  it("questsNaTela_AtivasETerminadas_AsAtivasPeloPrazoEAsTerminadasDaMaisRecente", () => {
    // Arrange
    const ativa = (id: string, terminaEm: string) => quest(id, { midia: "filme", quantidade: 2, dias: 7 }, terminaEm, { estado: "ativa" });
    const quests = [
      ativa("longe", "2027-02-01T03:00:00Z"),
      quest("completada-antes", { midia: "filme", quantidade: 1, dias: 7 }, "2026-12-20T03:00:00Z", { estado: "completada", completadaEm: "2026-12-01T12:00:00Z" }),
      ativa("perto", "2026-12-12T03:00:00Z"),
      quest("falhou-ontem", { midia: "livro", quantidade: 2, dias: 14 }, "2026-12-10T03:00:00Z", { estado: "falhou" }),
      ativa("meio", "2026-12-20T03:00:00Z"),
      quest("completada-hoje", { midia: "jogo", quantidade: 1, dias: 7 }, "2026-12-15T03:00:00Z", { estado: "completada", completadaEm: "2026-12-10T12:00:00Z" }),
      quest("desistida", { midia: "jogo", quantidade: 3, dias: 30 }, "2027-01-09T03:00:00Z", { estado: "desistida" }),
    ];

    // Act
    const { ativas, terminadas } = questsNaTela(quests, HOJE);

    // Assert: a desistida sai da tela
    expect(ativas.map((cartao) => cartao.id)).toEqual(["perto", "meio", "longe"]);
    expect(terminadas.map((cartao) => cartao.id)).toEqual(["completada-hoje", "falhou-ontem", "completada-antes"]);
  });
});

describe("recompensaDaNovaQuestNaTela", () => {
  it.each<[NovaSideQuest["midia"], number, string]>([
    ["jogo", 3, "Recompensa: +3.000 XP"],
    ["filme", 2, "Recompensa: +500 XP"],
    ["serie", 1, "Recompensa: +750 XP"],
    ["livro", 10, "Recompensa: +7.500 XP"],
    [null, 3, "Recompensa: a calcular"],
  ])("recompensaDaNovaQuestNaTela_%s%i_%s", (midia, quantidade, esperada) => {
    // Act
    const recompensa = recompensaDaNovaQuestNaTela({ midia, quantidade });

    // Assert
    expect(recompensa).toBe(esperada);
  });
});

describe("explicacaoDaRecompensa", () => {
  it.each<[NovaSideQuest["midia"], number, string]>([
    ["jogo", 3, "Metade do XP dos itens pedidos: 3 × 2.000 ÷ 2."],
    ["filme", 1, "Metade do XP dos itens pedidos: 1 × 500 ÷ 2."],
    [null, 3, "Metade da soma do XP dos itens que contarem, quando a quest for completada."],
  ])("explicacaoDaRecompensa_%s%i_DeOndeVem", (midia, quantidade, esperada) => {
    // Act
    const explicacao = explicacaoDaRecompensa({ midia, quantidade });

    // Assert
    expect(explicacao).toBe(esperada);
  });
});

describe("fimDaNovaQuest", () => {
  it.each([
    [1, "Vai até hoje, 10 de dezembro, às 23:59"],
    [2, "Vai até 11 de dezembro, às 23:59"],
    [30, "Vai até 8 de janeiro de 2027, às 23:59"],
    [89, "Vai até 8 de março de 2027, às 23:59"],
    [90, "Vai até 9 de março de 2027, às 23:59"],
  ])("fimDaNovaQuest_%iDias_%s", (dias, esperado) => {
    // Act
    const fim = fimDaNovaQuest(HOJE, dias);

    // Assert
    expect(fim).toBe(esperado);
  });

  it("fimDaNovaQuest_DiaPrimeiro_ComOOrdinal", () => {
    // Act: de 10 de dezembro, 22 dias vão até 31 de dezembro, e 23, até 1º de janeiro
    const fim = fimDaNovaQuest(HOJE, 23);

    // Assert
    expect(fim).toBe("Vai até 1º de janeiro de 2027, às 23:59");
  });
});

describe("as frases das quests", () => {
  it.each([
    ["quantidade", "A quantidade vai de 1 a 10."],
    ["prazo", "O prazo vai de 1 a 90 dias."],
    ["limite", "Você já tem 3 quests ativas. Complete ou desista de uma para criar outra."],
  ] as const)("MENSAGEM_DO_PROBLEMA_%s_%s", (problema, esperada) => {
    // Assert
    expect(MENSAGEM_DO_PROBLEMA[problema]).toBe(esperada);
  });

  it("textoDaQuestCompletada_TresJogos_NoAvisoDeXp", () => {
    // Act
    const texto = textoDaQuestCompletada("Concluir 3 jogos em 30 dias");

    // Assert
    expect(texto).toBe("Quest completada: Concluir 3 jogos em 30 dias");
  });
});
