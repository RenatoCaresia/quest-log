import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";
import {
  andamentoDaQuest,
  diasQueFaltam,
  problemaDaNovaQuest,
  recompensaDaNovaQuest,
  ultimoDiaDeUmaNovaQuest,
  xpQueAQuestPerde,
  type AndamentoDaQuest,
  type ItemParaQuests,
  type NovaSideQuest,
  type ProblemaDaNovaQuest,
  type SideQuest,
} from "./side-quests";

// Critérios em docs/features/ql-07-quests-e-metas.feature; regras em docs/regras-do-jogo.md.
const FUSO = "America/Sao_Paulo";
// Nos exemplos do Gherkin, hoje é 10 de dezembro de 2026: meio-dia em São Paulo.
const HOJE = { agora: new Date("2026-12-10T15:00:00.000Z"), fuso: FUSO };

describe("problemaDaNovaQuest", () => {
  it("problemaDaNovaQuest_OnzeFilmes_Quantidade", () => {
    // Arrange
    const nova = { midia: "filme" as const, quantidade: 11, dias: 30 };

    // Act
    const problema = problemaDaNovaQuest(nova, 0);

    // Assert
    expect(problema).toBe("quantidade");
  });

  // A quantidade vai de 1 a 10: o valor exato, um abaixo e um acima de cada ponta.
  it.each<[number, ProblemaDaNovaQuest | null]>([
    [0, "quantidade"],
    [1, null],
    [2, null],
    [9, null],
    [10, null],
    [11, "quantidade"],
    [2.5, "quantidade"],
    [-1, "quantidade"],
  ])("problemaDaNovaQuest_Quantidade%s_%s", (quantidade, esperado) => {
    // Act
    const problema = problemaDaNovaQuest({ midia: "filme", quantidade, dias: 30 }, 0);

    // Assert
    expect(problema).toBe(esperado);
  });

  // O prazo vai de 1 a 90 dias.
  it.each<[number, ProblemaDaNovaQuest | null]>([
    [0, "prazo"],
    [1, null],
    [2, null],
    [89, null],
    [90, null],
    [91, "prazo"],
    [1.5, "prazo"],
  ])("problemaDaNovaQuest_Prazo%s_%s", (dias, esperado) => {
    // Act
    const problema = problemaDaNovaQuest({ midia: "filme", quantidade: 2, dias }, 0);

    // Assert
    expect(problema).toBe(esperado);
  });

  // No máximo 3 quests ativas: com 2, cria a 3ª; com 3 ou mais (uma completada que voltou), não.
  it.each<[number, ProblemaDaNovaQuest | null]>([
    [0, null],
    [2, null],
    [3, "limite"],
    [4, "limite"],
  ])("problemaDaNovaQuest_%sAtivas_%s", (ativas, esperado) => {
    // Act
    const problema = problemaDaNovaQuest({ midia: null, quantidade: 3, dias: 30 }, ativas);

    // Assert
    expect(problema).toBe(esperado);
  });

  it("problemaDaNovaQuest_LimiteEQuantidadeErrada_LimiteVemPrimeiro", () => {
    // Arrange
    const nova: NovaSideQuest = { midia: "jogo", quantidade: 0, dias: 91 };

    // Act
    const problema = problemaDaNovaQuest(nova, 3);

    // Assert
    expect(problema).toBe("limite");
  });

  it("problemaDaNovaQuest_QuantidadeEPrazoErrados_QuantidadeVemPrimeiro", () => {
    // Act
    const problema = problemaDaNovaQuest({ midia: "jogo", quantidade: 11, dias: 0 }, 0);

    // Assert
    expect(problema).toBe("quantidade");
  });
});

describe("recompensaDaNovaQuest", () => {
  it("recompensaDaNovaQuest_TresJogos_MetadeDoXpDosJogos", () => {
    // Act
    const recompensa = recompensaDaNovaQuest({ midia: "jogo", quantidade: 3 });

    // Assert: 3 × 2.000 ÷ 2
    expect(recompensa).toBe(3000);
  });

  // Uma linha por mídia, com o Esquema "A recompensa de cada quest" do Gherkin.
  it.each<[string, NovaSideQuest["midia"], number, number | null]>([
    ["DoisFilmes", "filme", 2, 500],
    ["UmFilme", "filme", 1, 250],
    ["UmaSerie", "serie", 1, 750],
    ["DezLivros", "livro", 10, 7500],
    ["DezJogos", "jogo", 10, 10000],
    ["QualquerMidia_ACalcular", null, 3, null],
  ])("recompensaDaNovaQuest_%s", (_caso, midia, quantidade, esperado) => {
    // Act
    const recompensa = recompensaDaNovaQuest({ midia, quantidade });

    // Assert
    expect(recompensa).toBe(esperado);
  });
});

describe("ultimoDiaDeUmaNovaQuest", () => {
  it("ultimoDiaDeUmaNovaQuest_TrintaDiasEm10DeDezembro_8DeJaneiro", () => {
    // Act
    const ultimo = ultimoDiaDeUmaNovaQuest(HOJE, 30);

    // Assert: hoje conta como o 1º dia
    expect(ultimo).toBe("2027-01-08");
  });

  // O Esquema "O prazo vai de 1 a 90 dias, e hoje conta como o 1º dia" do Gherkin.
  it.each<[number, string]>([
    [1, "2026-12-10"],
    [2, "2026-12-11"],
    [89, "2027-03-08"],
    [90, "2027-03-09"],
  ])("ultimoDiaDeUmaNovaQuest_%sDias_%s", (dias, esperado) => {
    // Act
    const ultimo = ultimoDiaDeUmaNovaQuest(HOJE, dias);

    // Assert
    expect(ultimo).toBe(esperado);
  });

  // 23h de 10/12 em São Paulo já é 11/12 em UTC: o dia que vale é o de quem usa.
  it.each<[string, string, string]>([
    ["2026-12-11T01:59:00.000Z", FUSO, "2026-12-10"],
    ["2026-12-11T03:00:00.000Z", FUSO, "2026-12-11"],
    ["2026-12-10T23:30:00.000Z", "Asia/Tokyo", "2026-12-11"],
  ])("ultimoDiaDeUmaNovaQuest_UmDiaAs%sEm%s_%s", (agora, fuso, esperado) => {
    // Act
    const ultimo = ultimoDiaDeUmaNovaQuest({ agora: new Date(agora), fuso }, 1);

    // Assert
    expect(ultimo).toBe(esperado);
  });
});

// "Concluir 3 jogos em 30 dias", criada hoje ao meio-dia: vai até 8 de janeiro, às 23:59 em São
// Paulo (a meia-noite de 9 de janeiro é 03:00 em UTC).
const TRES_JOGOS: SideQuest = {
  midia: "jogo",
  quantidade: 3,
  criadaEm: "2026-12-10T15:00:00.000Z",
  terminaEm: "2027-01-09T03:00:00.000Z",
  desistidaEm: null,
};

function item(midia: Midia, status: StatusDoItem, primeiraConclusao: string | null): ItemParaQuests {
  return { midia, status, primeiraConclusao };
}

describe("andamentoDaQuest", () => {
  it("andamentoDaQuest_UmJogoConcluidoDepoisDeCriar_UmDeTres", () => {
    // Arrange
    const hades = item("jogo", "concluido", "2026-12-12T20:00:00.000Z");

    // Act
    const andamento = andamentoDaQuest(TRES_JOGOS, [hades], new Date("2026-12-13T12:00:00.000Z"));

    // Assert
    expect(andamento.placar).toEqual({ atual: 1, meta: 3 });
  });

  // O Esquema "O que não conta para a quest" e os instantes-limite do prazo.
  it.each<[string, ItemParaQuests, number]>([
    ["ConcluidoAntesDeCriar_NaoConta", item("jogo", "concluido", "2026-12-10T14:59:59.999Z"), 0],
    ["ConcluidoNoInstanteDaCriacao_Conta", item("jogo", "concluido", "2026-12-10T15:00:00.000Z"), 1],
    ["PrimeiraConclusaoAntesConcluidoDeNovoDepois_NaoConta", item("jogo", "concluido", "2026-12-01T12:00:00.000Z"), 0],
    ["ConcluidoAs2359DoUltimoDia_Conta", item("jogo", "concluido", "2027-01-09T02:59:59.999Z"), 1],
    ["ConcluidoAMeiaNoiteSeguinte_NaoConta", item("jogo", "concluido", "2027-01-09T03:00:00.000Z"), 0],
    ["FilmeNumaQuestDeJogos_NaoConta", item("filme", "concluido", "2026-12-12T20:00:00.000Z"), 0],
    ["JogoAbandonado_NaoConta", item("jogo", "abandonado", null), 0],
    ["JogoConcluidoEDesmarcado_NaoConta", item("jogo", "em_andamento", "2026-12-12T20:00:00.000Z"), 0],
    ["JogoEmQueroNuncaConcluido_NaoConta", item("jogo", "quero", null), 0],
  ])("andamentoDaQuest_%s", (_caso, jogo, esperado) => {
    // Act
    const andamento = andamentoDaQuest(TRES_JOGOS, [jogo], new Date("2026-12-13T12:00:00.000Z"));

    // Assert
    expect(andamento.placar.atual).toBe(esperado);
  });

  it("andamentoDaQuest_QualquerMidia_ContaTodasAsMidias", () => {
    // Arrange
    const tresItens: SideQuest = { ...TRES_JOGOS, midia: null };
    const itens = [item("filme", "concluido", "2026-12-11T12:00:00.000Z"), item("livro", "concluido", "2026-12-12T12:00:00.000Z")];

    // Act
    const andamento = andamentoDaQuest(tresItens, itens, new Date("2026-12-13T12:00:00.000Z"));

    // Assert
    expect(andamento.placar).toEqual({ atual: 2, meta: 3 });
  });

  it("andamentoDaQuest_TresJogosNoPrazo_CompletadaNaDataDoTerceiro", () => {
    // Arrange
    const jogos = [
      item("jogo", "concluido", "2026-12-20T12:00:00.000Z"),
      item("jogo", "concluido", "2026-12-11T12:00:00.000Z"),
      item("jogo", "concluido", "2026-12-15T12:00:00.000Z"),
    ];

    // Act
    const andamento = andamentoDaQuest(TRES_JOGOS, jogos, new Date("2026-12-21T12:00:00.000Z"));

    // Assert
    expect(andamento).toEqual({
      estado: "completada",
      placar: { atual: 3, meta: 3 },
      completadaEm: "2026-12-20T12:00:00.000Z",
      recompensa: 3000,
    });
  });

  it("andamentoDaQuest_QuatroJogosNumaQuestDeTres_PlacarParaNaMeta", () => {
    // Arrange
    const jogos = ["11", "12", "13", "14"].map((dia) => item("jogo", "concluido", `2026-12-${dia}T12:00:00.000Z`));

    // Act
    const andamento = andamentoDaQuest(TRES_JOGOS, jogos, new Date("2026-12-21T12:00:00.000Z"));

    // Assert: completada no 3º, e o 4º não muda nada
    expect(andamento.placar).toEqual({ atual: 3, meta: 3 });
    expect(andamento.completadaEm).toBe("2026-12-13T12:00:00.000Z");
  });

  // O Esquema "Desfazer uma quest completada": o andamento segue os itens de agora.
  it.each<[string, StatusDoItem, string, AndamentoDaQuest["estado"], number]>([
    ["DesmarcadoNoPrazo_VoltaAFicarAtiva", "em_andamento", "2026-12-21T12:00:00.000Z", "ativa", 2],
    ["DesmarcadoDepoisDoPrazo_Falhou", "em_andamento", "2027-01-10T12:00:00.000Z", "falhou", 2],
    ["CompletadaNoPrazoVistaDepoisDele_ContinuaCompletada", "concluido", "2027-01-10T12:00:00.000Z", "completada", 3],
    ["ConcluidoDeNovoNoPrazo_CompletadaDeNovo", "concluido", "2026-12-21T12:00:00.000Z", "completada", 3],
  ])("andamentoDaQuest_%s", (_caso, statusDoTerceiro, agora, estado, atual) => {
    // Arrange: os três jogos foram concluídos pela primeira vez dentro do prazo
    const jogos = [
      item("jogo", "concluido", "2026-12-11T12:00:00.000Z"),
      item("jogo", "concluido", "2026-12-12T12:00:00.000Z"),
      item("jogo", statusDoTerceiro, "2026-12-13T12:00:00.000Z"),
    ];

    // Act
    const andamento = andamentoDaQuest(TRES_JOGOS, jogos, new Date(agora));

    // Assert
    expect(andamento.estado).toBe(estado);
    expect(andamento.placar.atual).toBe(atual);
  });

  it("andamentoDaQuest_UmDosTresSaiMasUmQuartoConta_ContinuaCompletada", () => {
    // Arrange: o 3º foi desmarcado, mas um 4º jogo concluído no prazo também conta
    const jogos = [
      item("jogo", "concluido", "2026-12-11T12:00:00.000Z"),
      item("jogo", "concluido", "2026-12-12T12:00:00.000Z"),
      item("jogo", "em_andamento", "2026-12-13T12:00:00.000Z"),
      item("jogo", "concluido", "2026-12-14T12:00:00.000Z"),
    ];

    // Act
    const andamento = andamentoDaQuest(TRES_JOGOS, jogos, new Date("2026-12-21T12:00:00.000Z"));

    // Assert
    expect(andamento.estado).toBe("completada");
    expect(andamento.completadaEm).toBe("2026-12-14T12:00:00.000Z");
  });

  it("andamentoDaQuest_PrazoPassouComUmDeTres_Falhou", () => {
    // Arrange
    const hades = item("jogo", "concluido", "2026-12-12T20:00:00.000Z");

    // Act: a meia-noite de 9 de janeiro em São Paulo, o fim do prazo
    const andamento = andamentoDaQuest(TRES_JOGOS, [hades], new Date("2027-01-09T03:00:00.000Z"));

    // Assert
    expect(andamento.estado).toBe("falhou");
  });

  // O fim do prazo: um milissegundo antes, a quest ainda está ativa.
  it.each<[string, AndamentoDaQuest["estado"]]>([
    ["2027-01-09T02:59:59.999Z", "ativa"],
    ["2027-01-09T03:00:00.000Z", "falhou"],
    ["2027-01-09T03:00:00.001Z", "falhou"],
  ])("andamentoDaQuest_SemCompletarEm%s_%s", (agora, estado) => {
    // Act
    const andamento = andamentoDaQuest(TRES_JOGOS, [], new Date(agora));

    // Assert
    expect(andamento).toEqual({ estado, placar: { atual: 0, meta: 3 }, completadaEm: null, recompensa: 3000 });
  });

  it("andamentoDaQuest_Desistida_Desistida", () => {
    // Arrange
    const desistida: SideQuest = { ...TRES_JOGOS, desistidaEm: "2026-12-14T12:00:00.000Z" };
    const hades = item("jogo", "concluido", "2026-12-12T20:00:00.000Z");

    // Act
    const andamento = andamentoDaQuest(desistida, [hades], new Date("2026-12-15T12:00:00.000Z"));

    // Assert
    expect(andamento.estado).toBe("desistida");
  });

  it("andamentoDaQuest_QualquerMidiaCompletadaComDoisFilmesEUmJogo_MetadeDaSoma", () => {
    // Arrange
    const tresItens: SideQuest = { ...TRES_JOGOS, midia: null };
    const itens = [
      item("filme", "concluido", "2026-12-11T12:00:00.000Z"),
      item("filme", "concluido", "2026-12-12T12:00:00.000Z"),
      item("jogo", "concluido", "2026-12-13T12:00:00.000Z"),
    ];

    // Act
    const andamento = andamentoDaQuest(tresItens, itens, new Date("2026-12-14T12:00:00.000Z"));

    // Assert: (500 + 500 + 2.000) ÷ 2
    expect(andamento.recompensa).toBe(1500);
  });

  it.each<[string, ItemParaQuests[], number | null]>([
    ["Ativa_ACalcular", [item("jogo", "concluido", "2026-12-11T12:00:00.000Z")], null],
    [
      "QuatroItens_SoOsTresPrimeirosContam",
      [
        item("jogo", "concluido", "2026-12-14T12:00:00.000Z"),
        item("filme", "concluido", "2026-12-11T12:00:00.000Z"),
        item("serie", "concluido", "2026-12-12T12:00:00.000Z"),
        item("livro", "concluido", "2026-12-13T12:00:00.000Z"),
      ],
      1750,
    ],
  ])("andamentoDaQuest_QualquerMidia%s", (_caso, itens, esperado) => {
    // Act
    const andamento = andamentoDaQuest({ ...TRES_JOGOS, midia: null }, itens, new Date("2026-12-20T12:00:00.000Z"));

    // Assert: (500 + 1.500 + 1.500) ÷ 2, sem o jogo, que veio depois
    expect(andamento.recompensa).toBe(esperado);
  });
});

// O Esquema "A pergunta de desmarcar conta o XP das quests que seriam desfeitas" (decidido em
// 10/12/2026): o XP que a quest deixa de valer quando os itens mudam.
describe("xpQueAQuestPerde", () => {
  const DOIS_FILMES: SideQuest = { ...TRES_JOGOS, midia: "filme", quantidade: 2 };
  const MATRIX = item("filme", "concluido", "2026-12-11T12:00:00.000Z");
  const DUNA = item("filme", "concluido", "2026-12-12T12:00:00.000Z");
  const DEPOIS = new Date("2026-12-13T12:00:00.000Z");

  it("xpQueAQuestPerde_DesmarcarUmFilmeQueCompletou_ARecompensa", () => {
    // Arrange
    const matrixDesmarcado = { ...MATRIX, status: "em_andamento" as const };

    // Act
    const perde = xpQueAQuestPerde(DOIS_FILMES, [MATRIX, DUNA], [matrixDesmarcado, DUNA], DEPOIS);

    // Assert
    expect(perde).toBe(500);
  });

  const desmarcado = (filme: ItemParaQuests) => ({ ...filme, status: "em_andamento" as const });
  const TERCEIRO = item("filme", "concluido", "2026-12-12T18:00:00.000Z");
  const ANTES_DE_CRIAR = item("filme", "concluido", "2026-12-01T12:00:00.000Z");

  it.each<[string, SideQuest, ItemParaQuests[], ItemParaQuests[], Date, number]>([
    ["MatrixNaoContou_Nada", DOIS_FILMES, [ANTES_DE_CRIAR, DUNA], [desmarcado(ANTES_DE_CRIAR), DUNA], DEPOIS, 0],
    ["QuestAindaAtiva_Nada", DOIS_FILMES, [MATRIX], [desmarcado(MATRIX)], DEPOIS, 0],
    ["UmTerceiroFilmeTomaOLugar_Nada", DOIS_FILMES, [MATRIX, DUNA, TERCEIRO], [desmarcado(MATRIX), DUNA, TERCEIRO], DEPOIS, 0],
    ["PrazoJaPassou_ARecompensa", DOIS_FILMES, [MATRIX, DUNA], [desmarcado(MATRIX), DUNA], new Date("2027-02-01T12:00:00.000Z"), 500],
    ["TirarDoBacklog_ARecompensa", DOIS_FILMES, [MATRIX, DUNA], [DUNA], DEPOIS, 500],
    ["Desistida_Nada", { ...DOIS_FILMES, desistidaEm: "2026-12-11T13:00:00.000Z" }, [MATRIX, DUNA], [desmarcado(MATRIX), DUNA], DEPOIS, 0],
    // Qualquer mídia: sem o jogo, um livro toma o lugar, e a recompensa cai de 1.250 para 1.000.
    [
      "QualquerMidiaComOutroItemNoLugar_ADiferenca",
      { ...TRES_JOGOS, midia: null, quantidade: 2 },
      [item("filme", "concluido", "2026-12-11T12:00:00.000Z"), item("jogo", "concluido", "2026-12-12T12:00:00.000Z"), item("livro", "concluido", "2026-12-12T18:00:00.000Z")],
      [item("filme", "concluido", "2026-12-11T12:00:00.000Z"), item("jogo", "em_andamento", "2026-12-12T12:00:00.000Z"), item("livro", "concluido", "2026-12-12T18:00:00.000Z")],
      DEPOIS,
      250,
    ],
  ])("xpQueAQuestPerde_%s", (_caso, quest, antes, depois, agora, esperado) => {
    // Act
    const perde = xpQueAQuestPerde(quest, antes, depois, agora);

    // Assert
    expect(perde).toBe(esperado);
  });
});

describe("diasQueFaltam", () => {
  it("diasQueFaltam_De10DeDezembroA8DeJaneiro_29SemContarHoje", () => {
    // Act
    const dias = diasQueFaltam(HOJE, "2027-01-08");

    // Assert
    expect(dias).toBe(29);
  });

  // O último dia, um antes e dois antes; e 23:59 e meia-noite de quem usa, que em UTC já são o dia seguinte.
  it.each<[string, string, string, number]>([
    ["2026-12-10T15:00:00.000Z", FUSO, "2026-12-10", 0],
    ["2026-12-10T15:00:00.000Z", FUSO, "2026-12-11", 1],
    ["2026-12-10T15:00:00.000Z", FUSO, "2026-12-12", 2],
    ["2026-12-11T02:59:59.999Z", FUSO, "2026-12-11", 1],
    ["2026-12-11T03:00:00.000Z", FUSO, "2026-12-11", 0],
    ["2026-12-10T23:30:00.000Z", "Asia/Tokyo", "2026-12-12", 1],
    // O relógio muda de hora em Nova York em 14 de março: os dias continuam inteiros.
    ["2027-03-13T17:00:00.000Z", "America/New_York", "2027-03-15", 2],
  ])("diasQueFaltam_As%sEm%sAte%s_%i", (agora, fuso, ultimoDia, esperado) => {
    // Act
    const dias = diasQueFaltam({ agora: new Date(agora), fuso }, ultimoDia);

    // Assert
    expect(dias).toBe(esperado);
  });
});
