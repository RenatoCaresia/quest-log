import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import type { StatusDoItem } from "@/domain/backlog/status";
import { conquistasADesbloquear, placar, quandoFoiCumprida, type Conquista, type Historico, type ItemParaConquistas } from "./conquistas";

// Critérios em docs/features/ql-06-conquistas.feature; regras em docs/regras-do-jogo.md.
const FUSO = "America/Sao_Paulo";

function item(midia: Midia, status: StatusDoItem, statusDesde: string, avaliadoEm: string | null = null): ItemParaConquistas {
  return { midia, status, statusDesde, avaliadoEm };
}

/** Itens da mídia concluídos um por dia, a partir de 1º de novembro, do último para o primeiro. */
function concluidos(midia: Midia, quantidade: number): ItemParaConquistas[] {
  return Array.from({ length: quantidade }, (_, i) => item(midia, "concluido", diaDeNovembro(i + 1))).reverse();
}

/** Itens concluídos em novembro e avaliados em dezembro, um por dia, do último para o primeiro. */
function avaliados(quantidade: number): ItemParaConquistas[] {
  return Array.from({ length: quantidade }, (_, i) => item("filme", "concluido", diaDeNovembro(i + 1), diaDeDezembro(i + 1))).reverse();
}

function diaDeDezembro(dia: number): string {
  return `2026-12-${String(dia).padStart(2, "0")}T12:00:00.000Z`;
}

function diaDeNovembro(dia: number): string {
  return `2026-11-${String(dia).padStart(2, "0")}T12:00:00.000Z`;
}

function historicoCom(itens: ItemParaConquistas[], sideQuestsCompletadasEm: string[] = []): Historico {
  return { itens, sideQuestsCompletadasEm };
}

describe("quandoFoiCumprida", () => {
  it("quandoFoiCumprida_PrimeiroPassoComUmItemConcluido_DataDaConclusao", () => {
    // Arrange
    const matrix = item("filme", "concluido", "2026-12-03T15:00:00.000Z");

    // Act
    const quando = quandoFoiCumprida("primeiro-passo", historicoCom([matrix]), FUSO);

    // Assert
    expect(quando).toBe("2026-12-03T15:00:00.000Z");
  });

  // O primeiro item concluído de todos: o mais antigo entre as conclusões de agora.
  it.each<[string, ItemParaConquistas[], string | null]>([
    ["SemItens_Null", [], null],
    ["SoEmQueroEAbandonado_Null", [item("filme", "quero", "2026-12-01T12:00:00.000Z"), item("jogo", "abandonado", "2026-12-02T12:00:00.000Z")], null],
    ["UmConcluidoEntreOutros_DataDele", [item("filme", "quero", "2026-12-01T12:00:00.000Z"), item("livro", "concluido", "2026-12-05T12:00:00.000Z")], "2026-12-05T12:00:00.000Z"],
    ["OMaisAntigoDepoisNaLista_OMaisAntigo", [item("filme", "concluido", "2026-12-05T12:00:00.000Z"), item("serie", "concluido", "2026-11-20T12:00:00.000Z")], "2026-11-20T12:00:00.000Z"],
  ])("quandoFoiCumprida_PrimeiroPasso%s", (_caso, itens, esperado) => {
    // Act
    const quando = quandoFoiCumprida("primeiro-passo", historicoCom(itens), FUSO);

    // Assert
    expect(quando).toBe(esperado);
  });

  // Os valores-limite de cada contagem: um abaixo, o exato e um acima. A data é a do item que
  // completou a contagem (o 10º filme, a 5ª série), pelas conclusões de agora.
  it.each<[Conquista, number, string | null, Midia]>([
    ["cinefilo-1", 9, null, "filme"],
    ["cinefilo-1", 10, diaDeNovembro(10), "filme"],
    ["cinefilo-1", 11, diaDeNovembro(10), "filme"],
    ["seriador-1", 4, null, "serie"],
    ["seriador-1", 5, diaDeNovembro(5), "serie"],
    ["seriador-1", 6, diaDeNovembro(5), "serie"],
    ["leitor-1", 4, null, "livro"],
    ["leitor-1", 5, diaDeNovembro(5), "livro"],
    ["leitor-1", 6, diaDeNovembro(5), "livro"],
    ["zerador-1", 4, null, "jogo"],
    ["zerador-1", 5, diaDeNovembro(5), "jogo"],
    ["zerador-1", 6, diaDeNovembro(5), "jogo"],
  ])("quandoFoiCumprida_%s_Com%iConcluidos_%s", (conquista, quantidade, esperado, midia) => {
    // Act
    const quando = quandoFoiCumprida(conquista, historicoCom(concluidos(midia, quantidade)), FUSO);

    // Assert
    expect(quando).toBe(esperado);
  });

  it("quandoFoiCumprida_CinefiloComOutrasMidiasEUmFilmeEmAndamento_Null", () => {
    // Arrange: 9 filmes concluídos; a série e o filme em andamento não contam para o Cinéfilo I.
    const itens = [
      ...concluidos("filme", 9),
      item("serie", "concluido", diaDeNovembro(20)),
      item("filme", "em_andamento", diaDeNovembro(21)),
    ];

    // Act
    const quando = quandoFoiCumprida("cinefilo-1", historicoCom(itens), FUSO);

    // Assert
    expect(quando).toBeNull();
  });

  // O Multiverso: ao menos um item concluído de cada mídia. A data é a de quando a última mídia
  // ganhou o seu primeiro item concluído.
  it.each<[string, ItemParaConquistas[], string | null]>([
    ["FaltaOJogo_Null", [item("filme", "concluido", diaDeNovembro(1)), item("serie", "concluido", diaDeNovembro(2)), item("livro", "concluido", diaDeNovembro(3))], null],
    [
      "JogoEmAndamento_Null",
      [item("filme", "concluido", diaDeNovembro(1)), item("serie", "concluido", diaDeNovembro(2)), item("livro", "concluido", diaDeNovembro(3)), item("jogo", "em_andamento", diaDeNovembro(4))],
      null,
    ],
    [
      "AsQuatro_DataDoPrimeiroJogo",
      [item("jogo", "concluido", diaDeNovembro(10)), item("filme", "concluido", diaDeNovembro(1)), item("livro", "concluido", diaDeNovembro(2)), item("serie", "concluido", diaDeNovembro(3))],
      diaDeNovembro(10),
    ],
    [
      "DoisFilmes_ContaOPrimeiro",
      [item("filme", "concluido", diaDeNovembro(20)), item("filme", "concluido", diaDeNovembro(5)), item("serie", "concluido", diaDeNovembro(2)), item("livro", "concluido", diaDeNovembro(3)), item("jogo", "concluido", diaDeNovembro(4))],
      diaDeNovembro(5),
    ],
  ])("quandoFoiCumprida_Multiverso%s", (_caso, itens, esperado) => {
    // Act
    const quando = quandoFoiCumprida("multiverso", historicoCom(itens), FUSO);

    // Assert
    expect(quando).toBe(esperado);
  });

  // O Crítico conta os itens com nota agora. A data é a da 10ª nota, e não a da conclusão.
  it.each<[string, ItemParaConquistas[], string | null]>([
    ["Com9Notas_Null", avaliados(9), null],
    ["Com10Notas_DataDa10aNota", avaliados(10), diaDeDezembro(10)],
    ["Com11Notas_DataDa10aNota", avaliados(11), diaDeDezembro(10)],
    ["Com9NotasE3ConcluidosSemNota_Null", [...avaliados(9), ...concluidos("serie", 3)], null],
    // Os sem nota no começo da lista: contados por engano, o 10º seria uma das notas.
    ["SemNotaNoComecoDaListaCom9Notas_Null", [...concluidos("serie", 1), ...avaliados(9)], null],
  ])("quandoFoiCumprida_Critico%s", (_caso, itens, esperado) => {
    // Act
    const quando = quandoFoiCumprida("critico", historicoCom(itens), FUSO);

    // Assert
    expect(quando).toBe(esperado);
  });

  // O Desapego: o primeiro item abandonado entre os de agora.
  it.each<[string, ItemParaConquistas[], string | null]>([
    ["SemAbandonados_Null", [item("filme", "concluido", diaDeNovembro(1)), item("jogo", "pausado", diaDeNovembro(2))], null],
    ["UmAbandonado_DataDoAbandono", [item("filme", "concluido", diaDeNovembro(1)), item("livro", "abandonado", diaDeNovembro(7))], diaDeNovembro(7)],
    ["DoisAbandonados_OMaisAntigo", [item("livro", "abandonado", diaDeNovembro(9)), item("jogo", "abandonado", diaDeNovembro(4))], diaDeNovembro(4)],
  ])("quandoFoiCumprida_Desapego%s", (_caso, itens, esperado) => {
    // Act
    const quando = quandoFoiCumprida("desapego", historicoCom(itens), FUSO);

    // Assert
    expect(quando).toBe(esperado);
  });

  // A Missão Cumprida: a primeira side quest completada (as side quests chegam com a QL-07).
  it.each<[string, string[], string | null]>([
    ["SemSideQuests_Null", [], null],
    ["DuasSideQuests_AMaisAntiga", [diaDeDezembro(8), diaDeDezembro(2)], diaDeDezembro(2)],
  ])("quandoFoiCumprida_MissaoCumprida%s", (_caso, sideQuests, esperado) => {
    // Arrange: com itens concluídos, que não contam para a Missão Cumprida.
    const historico = historicoCom(concluidos("filme", 3), sideQuests);

    // Act
    const quando = quandoFoiCumprida("missao-cumprida", historico, FUSO);

    // Assert
    expect(quando).toBe(esperado);
  });

  // O Maratonista: 3 itens concluídos em quaisquer 7 dias corridos, contando o dia da conclusão.
  // Entre a primeira e a terceira cabem no máximo 6 dias. A data é a da primeira vez que cumpriu.
  it.each<[string, number[], string | null]>([
    ["Dias1E4E7_Dia7", [1, 4, 7], diaDeDezembro(7)],
    ["Dias1E4E8_Null", [1, 4, 8], null],
    ["Dias1E4E4_Dia4", [1, 4, 4], diaDeDezembro(4)],
    ["SoDoisItens_Null", [1, 2], null],
    ["ForaDeOrdem_Dia7", [7, 1, 4], diaDeDezembro(7)],
    ["DuasVezes_APrimeira", [20, 1, 21, 2, 22, 3], diaDeDezembro(3)],
    ["SoNaSegundaJanela_Dia14", [1, 10, 12, 14], diaDeDezembro(14)],
  ])("quandoFoiCumprida_Maratonista%s", (_caso, dias, esperado) => {
    // Arrange: um item diferente concluído em cada dia de dezembro da lista.
    const itens = dias.map((dia) => item("filme", "concluido", diaDeDezembro(dia)));

    // Act
    const quando = quandoFoiCumprida("maratonista", historicoCom(itens), FUSO);

    // Assert
    expect(quando).toBe(esperado);
  });

  it("quandoFoiCumprida_MaratonistaComUmEmAndamento_Null", () => {
    // Arrange: só contam os itens concluídos.
    const itens = [item("filme", "concluido", diaDeDezembro(1)), item("jogo", "concluido", diaDeDezembro(2)), item("livro", "em_andamento", diaDeDezembro(3))];

    // Act
    const quando = quandoFoiCumprida("maratonista", historicoCom(itens), FUSO);

    // Assert
    expect(quando).toBeNull();
  });

  // Os dias seguem o fuso de quem usa. 23h de 7/12 em São Paulo já é 8/12 em UTC: de 1º a 7/12
  // são 7 dias corridos em São Paulo, mas de 1º a 8/12 são 8 em UTC.
  it.each<[string, string, string | null]>([
    ["SaoPaulo_Cumprida", "America/Sao_Paulo", "2026-12-08T02:00:00.000Z"],
    ["UTC_Null", "UTC", null],
  ])("quandoFoiCumprida_MaratonistaComAUltimaAs23hNoFuso%s", (_caso, fuso, esperado) => {
    // Arrange
    const itens = [item("filme", "concluido", diaDeDezembro(1)), item("serie", "concluido", diaDeDezembro(4)), item("jogo", "concluido", "2026-12-08T02:00:00.000Z")];

    // Act
    const quando = quandoFoiCumprida("maratonista", historicoCom(itens), fuso);

    // Assert
    expect(quando).toBe(esperado);
  });
});

describe("conquistasADesbloquear", () => {
  // Dois filmes por semana, de 2/11 a 3/12: nunca 3 em 7 dias, então o Maratonista fica de fora.
  const DIAS_DOS_10_FILMES = ["2026-11-02", "2026-11-02", "2026-11-09", "2026-11-09", "2026-11-16", "2026-11-16", "2026-11-23", "2026-11-23", "2026-11-30", "2026-12-03"];
  const filmesNosDias = (dias: string[]) => dias.map((dia) => item("filme", "concluido", `${dia}T15:00:00.000Z`));

  it("conquistasADesbloquear_RetroativasCom10Filmes_PrimeiroPassoECinefiloNasDatasDeQuandoCumpriu", () => {
    // Arrange: o cenário "As conquistas retroativas".
    const itens = filmesNosDias(DIAS_DOS_10_FILMES);

    // Act
    const desbloqueios = conquistasADesbloquear(historicoCom(itens), new Set(), FUSO);

    // Assert
    expect(desbloqueios).toEqual([
      { conquista: "primeiro-passo", em: "2026-11-02T15:00:00.000Z" },
      { conquista: "cinefilo-1", em: "2026-12-03T15:00:00.000Z" },
    ]);
  });

  it("conquistasADesbloquear_JaDesbloqueadas_NaoDesbloqueiaDeNovo", () => {
    // Arrange: o cenário "Uma conquista não se desbloqueia duas vezes", com o 11º filme em 10/12.
    const itens = filmesNosDias([...DIAS_DOS_10_FILMES, "2026-12-10"]);
    const desbloqueadas = new Set<Conquista>(["primeiro-passo", "cinefilo-1"]);

    // Act
    const desbloqueios = conquistasADesbloquear(historicoCom(itens), desbloqueadas, FUSO);

    // Assert
    expect(desbloqueios).toEqual([]);
  });

  it("conquistasADesbloquear_10oFilmeHojeCom2NosUltimos6Dias_MaratonistaECinefilo", () => {
    // Arrange: o cenário "Uma ação, duas conquistas". 7 filmes em outubro, 2 nos últimos 6 dias
    // e o 10º hoje, 10/12.
    const outubro = Array.from({ length: 7 }, (_, i) => item("filme", "concluido", `2026-10-${String(i * 4 + 1).padStart(2, "0")}T12:00:00.000Z`));
    const itens = [...outubro, item("filme", "concluido", diaDeDezembro(5)), item("filme", "concluido", diaDeDezembro(8)), item("filme", "concluido", diaDeDezembro(10))];

    // Act
    const desbloqueios = conquistasADesbloquear(historicoCom(itens), new Set<Conquista>(["primeiro-passo"]), FUSO);

    // Assert
    expect(desbloqueios).toEqual([
      { conquista: "maratonista", em: diaDeDezembro(10) },
      { conquista: "cinefilo-1", em: diaDeDezembro(10) },
    ]);
  });
});

describe("placar", () => {
  // Hoje é 10/12/2026, às 15h em São Paulo.
  const HOJE = { agora: new Date("2026-12-10T18:00:00.000Z"), fuso: FUSO };

  it("placar_CinefiloCom4Filmes_4De10", () => {
    // Act
    const resultado = placar("cinefilo-1", historicoCom(concluidos("filme", 4)), HOJE);

    // Assert
    expect(resultado).toEqual({ atual: 4, meta: 10 });
  });

  // O placar conta o mesmo que a regra, pelo estado atual, e para na meta.
  it.each<[Conquista, string, number, number, ItemParaConquistas[]]>([
    ["primeiro-passo", "SemConcluidos", 0, 1, [item("filme", "em_andamento", diaDeNovembro(1))]],
    ["primeiro-passo", "Com2Concluidos", 1, 1, concluidos("serie", 2)],
    ["cinefilo-1", "Com9FilmesEUmaSerie", 9, 10, [...concluidos("filme", 9), item("serie", "concluido", diaDeNovembro(20))]],
    ["cinefilo-1", "Com11Filmes", 10, 10, concluidos("filme", 11)],
    ["seriador-1", "Com3Series", 3, 5, concluidos("serie", 3)],
    ["leitor-1", "Com4Livros", 4, 5, concluidos("livro", 4)],
    ["zerador-1", "Com6Jogos", 5, 5, concluidos("jogo", 6)],
    ["multiverso", "ComFilmeELivro", 2, 4, [...concluidos("filme", 2), ...concluidos("livro", 1)]],
    ["multiverso", "ComUmJogoEmAndamento", 0, 4, [item("jogo", "em_andamento", diaDeNovembro(1))]],
    ["critico", "Com4NotasE2SemNota", 4, 10, [...avaliados(4), ...concluidos("serie", 2)]],
    ["missao-cumprida", "SemSideQuests", 0, 1, concluidos("filme", 3)],
    ["desapego", "SemAbandonados", 0, 1, [item("jogo", "pausado", diaDeNovembro(1))]],
    ["desapego", "ComDoisAbandonados", 1, 1, [item("jogo", "abandonado", diaDeNovembro(1)), item("livro", "abandonado", diaDeNovembro(2))]],
  ])("placar_%s%s_%iDe%i", (conquista, _caso, atual, meta, itens) => {
    // Act
    const resultado = placar(conquista, historicoCom(itens), HOJE);

    // Assert
    expect(resultado).toEqual({ atual, meta });
  });

  // O placar do Maratonista conta as conclusões de hoje e dos 6 dias antes, no fuso.
  it.each<[string, number, number[]]>([
    ["Dias3E10", 1, [3, 10]],
    ["Dias4E10", 2, [4, 10]],
    ["Dias4E5E10", 3, [4, 5, 10]],
    ["SoDia9EmAndamento", 0, []],
  ])("placar_Maratonista%s_%iDe3", (_caso, atual, dias) => {
    // Arrange: um item diferente concluído em cada dia de dezembro, e um em andamento no dia 9.
    const itens = [...dias.map((dia) => item("filme", "concluido", diaDeDezembro(dia))), item("livro", "em_andamento", diaDeDezembro(9))];

    // Act
    const resultado = placar("maratonista", historicoCom(itens), HOJE);

    // Assert
    expect(resultado).toEqual({ atual, meta: 3 });
  });

  // 23h de 3/12 em São Paulo já é 4/12 em UTC: fora da janela em São Paulo, dentro em UTC.
  it.each<[string, number, string]>([
    ["SaoPaulo", 1, "America/Sao_Paulo"],
    ["UTC", 2, "UTC"],
  ])("placar_MaratonistaComUmaAs23hDe3De12NoFuso%s_%iDe3", (_caso, atual, fuso) => {
    // Arrange
    const itens = [item("filme", "concluido", "2026-12-04T02:00:00.000Z"), item("jogo", "concluido", diaDeDezembro(10))];

    // Act
    const resultado = placar("maratonista", historicoCom(itens), { agora: HOJE.agora, fuso });

    // Assert
    expect(resultado).toEqual({ atual, meta: 3 });
  });

  it("placar_MissaoCumpridaComUmaSideQuest_1De1", () => {
    // Arrange: sem itens abandonados, para a Missão Cumprida não emprestar a conta do Desapego.
    const historico = historicoCom(concluidos("filme", 2), [diaDeDezembro(2)]);

    // Act
    const resultado = placar("missao-cumprida", historico, HOJE);

    // Assert
    expect(resultado).toEqual({ atual: 1, meta: 1 });
  });
});
