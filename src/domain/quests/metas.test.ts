import { describe, expect, it } from "vitest";
import { andamentoDaMeta, anosDaNovaMeta, concluidosNoAno, periodoDoAno, xpQueAMetaPerde, problemaDaNovaMeta, recompensaDaMeta, type MetaAnual, type NovaMeta } from "./metas";
import type { ItemParaQuests } from "./side-quests";

// Critérios em docs/features/ql-07-quests-e-metas.feature; regras em docs/regras-do-jogo.md.
const NENHUM_NO_ANO = { anos: [2026], concluidosNoAno: 0 };

describe("problemaDaNovaMeta", () => {
  it("problemaDaNovaMeta_Quantidade101_Quantidade", () => {
    // Arrange
    const nova: NovaMeta = { midia: "filme", quantidade: 101, ano: 2026 };

    // Act
    const problema = problemaDaNovaMeta(nova, NENHUM_NO_ANO);

    // Assert
    expect(problema).toBe("quantidade");
  });

  // O Esquema "A meta precisa pedir mais do que já concluí no ano", sem nada concluído.
  it.each([
    [0, "quantidade"],
    [1, null],
    [2, null],
    [99, null],
    [100, null],
    [101, "quantidade"],
    [-1, "quantidade"],
    [2.5, "quantidade"],
  ])("problemaDaNovaMeta_Quantidade%s_%s", (quantidade, esperado) => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "filme", quantidade, ano: 2026 }, NENHUM_NO_ANO);

    // Assert
    expect(problema).toBe(esperado);
  });
});

describe("problemaDaNovaMeta, pedir mais", () => {
  it("problemaDaNovaMeta_CincoConcluidosMetaDeCinco_PedirMais", () => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "filme", quantidade: 5, ano: 2026 }, { ...NENHUM_NO_ANO, concluidosNoAno: 5 });

    // Assert
    expect(problema).toBe("pedir-mais");
  });

  it.each([
    [5, 4, "pedir-mais"],
    [5, 5, "pedir-mais"],
    [5, 6, null],
    // A quantidade vem antes: 0 é "de 1 a 100", mesmo com nada a pedir a mais.
    [5, 0, "quantidade"],
    [100, 100, "pedir-mais"],
    [100, 101, "quantidade"],
  ])("problemaDaNovaMeta_%iConcluidosMetaDe%i_%s", (concluidosNoAno, quantidade, esperado) => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "filme", quantidade, ano: 2026 }, { ...NENHUM_NO_ANO, concluidosNoAno });

    // Assert
    expect(problema).toBe(esperado);
  });
});

describe("problemaDaNovaMeta, uma por mídia em cada ano", () => {
  it("problemaDaNovaMeta_JaTemMetaDeLivrosEm2026_JaExiste", () => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "livro", quantidade: 24, ano: 2026 }, { ...NENHUM_NO_ANO, jaTemMeta: true });

    // Assert
    expect(problema).toBe("ja-existe");
  });

  it.each([
    ["SemMeta", false, null],
    ["ComMetaEQuantidadeErrada_JaExisteVemAntes", true, "ja-existe"],
  ] as const)("problemaDaNovaMeta_%s", (_caso, jaTemMeta, esperado) => {
    // Act
    const quantidade = jaTemMeta ? 0 : 24;
    const problema = problemaDaNovaMeta({ midia: "livro", quantidade, ano: 2026 }, { ...NENHUM_NO_ANO, jaTemMeta });

    // Assert
    expect(problema).toBe(esperado);
  });
});

describe("problemaDaNovaMeta, o ano", () => {
  it("problemaDaNovaMeta_MetaDe2027EmNovembroDe2026_Ano", () => {
    // Act: em novembro, só dá para criar a meta de 2026
    const problema = problemaDaNovaMeta({ midia: "livro", quantidade: 24, ano: 2027 }, NENHUM_NO_ANO);

    // Assert
    expect(problema).toBe("ano");
  });

  const DEZEMBRO = { anos: [2026, 2027], concluidosNoAno: 0 };
  it.each([
    ["2025EmDezembroDe2026_Ano", 2025, DEZEMBRO, "ano"],
    ["2026EmDezembro", 2026, DEZEMBRO, null],
    ["2027EmDezembro", 2027, DEZEMBRO, null],
    ["2028EmDezembro_Ano", 2028, DEZEMBRO, "ano"],
    ["AnoErradoComMetaJaExistente_AnoVemAntes", 2028, { ...DEZEMBRO, jaTemMeta: true }, "ano"],
  ] as const)("problemaDaNovaMeta_%s", (_caso, ano, contexto, esperado) => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "livro", quantidade: 24, ano }, contexto);

    // Assert
    expect(problema).toBe(esperado);
  });
});

// O Esquema "Em dezembro, dá para criar a meta do ano seguinte", no fuso de quem usa.
describe("anosDaNovaMeta", () => {
  it("anosDaNovaMeta_PrimeiroDeDezembro_EsteAnoEOSeguinte", () => {
    // Arrange: 1º de dezembro de 2026, ao meio-dia em São Paulo
    const relogio = { agora: new Date("2026-12-01T15:00:00.000Z"), fuso: "America/Sao_Paulo" };

    // Act
    const anos = anosDaNovaMeta(relogio);

    // Assert
    expect(anos).toEqual([2026, 2027]);
  });

  it.each([
    ["30DeNovembro", "2026-11-30T15:00:00.000Z", [2026]],
    ["30DeNovembroAs2359EmSaoPaulo_AindaNovembro", "2026-12-01T02:59:59.999Z", [2026]],
    ["1DeDezembroAMeiaNoiteEmSaoPaulo", "2026-12-01T03:00:00.000Z", [2026, 2027]],
    ["31DeDezembroAs2359EmSaoPaulo", "2027-01-01T02:59:59.999Z", [2026, 2027]],
    ["1DeJaneiroAMeiaNoiteEmSaoPaulo_SoOAnoNovo", "2027-01-01T03:00:00.000Z", [2027]],
    ["15DeJunho", "2026-06-15T15:00:00.000Z", [2026]],
  ])("anosDaNovaMeta_%s", (_caso, agora, esperado) => {
    // Act
    const anos = anosDaNovaMeta({ agora: new Date(agora), fuso: "America/Sao_Paulo" });

    // Assert
    expect(anos).toEqual(esperado);
  });
});

// O Esquema "O título de cada meta", com a recompensa.
describe("recompensaDaMeta", () => {
  it("recompensaDaMeta_Ler24Livros_18000", () => {
    // Act: 24 × 1.500 ÷ 2
    const recompensa = recompensaDaMeta({ midia: "livro", quantidade: 24 });

    // Assert
    expect(recompensa).toBe(18000);
  });

  it.each([
    ["filme", 30, 7500],
    ["serie", 5, 3750],
    ["livro", 24, 18000],
    ["jogo", 10, 10000],
    ["filme", 1, 250],
    ["jogo", 100, 100000],
  ] as const)("recompensaDaMeta_%s%i_%i", (midia, quantidade, esperada) => {
    // Act
    const recompensa = recompensaDaMeta({ midia, quantidade });

    // Assert
    expect(recompensa).toBe(esperada);
  });
});

// O ano de 2026 em São Paulo: da meia-noite de 1º/1 à de 1º/1/2027, em UTC.
const LER_24_LIVROS_EM_2026: MetaAnual = {
  midia: "livro",
  quantidade: 24,
  comecaEm: "2026-01-01T03:00:00.000Z",
  terminaEm: "2027-01-01T03:00:00.000Z",
};
const EM_DEZEMBRO = new Date("2026-12-11T15:00:00.000Z");

function livrosConcluidosEm(...datas: string[]): ItemParaQuests[] {
  return datas.map((data) => ({ midia: "livro", status: "concluido", primeiraConclusao: data }));
}

describe("andamentoDaMeta", () => {
  it("andamentoDaMeta_CincoLivrosConcluidosEm2026_Ativa5De24", () => {
    // Arrange: 5 livros concluídos em 2026, antes de a meta ser criada
    const itens = livrosConcluidosEm("2026-02-01T12:00:00.000Z", "2026-03-01T12:00:00.000Z", "2026-04-01T12:00:00.000Z", "2026-05-01T12:00:00.000Z", "2026-06-01T12:00:00.000Z");

    // Act
    const andamento = andamentoDaMeta(LER_24_LIVROS_EM_2026, itens, EM_DEZEMBRO);

    // Assert
    expect(andamento).toEqual({ estado: "ativa", placar: { atual: 5, meta: 24 }, completadaEm: null, recompensa: 18000 });
  });

  it("andamentoDaMeta_LivroConcluidoPelaPrimeiraVezEm2025_NaoConta", () => {
    // Arrange: concluído em 2025, desmarcado e concluído de novo em 2026: a primeira conclusão é de 2025
    const itens = livrosConcluidosEm("2025-06-01T12:00:00.000Z");

    // Act
    const andamento = andamentoDaMeta(LER_24_LIVROS_EM_2026, itens, EM_DEZEMBRO);

    // Assert
    expect(andamento.placar.atual).toBe(0);
  });

  // O Esquema "O que conta para a meta é o ano da primeira conclusão", e os limites do ano no fuso.
  it.each([
    ["ConcluidoEm2026_Conta", { midia: "livro", status: "concluido", primeiraConclusao: "2026-07-01T12:00:00.000Z" }, 1],
    ["ConcluidoEm2025_NaoConta", { midia: "livro", status: "concluido", primeiraConclusao: "2025-07-01T12:00:00.000Z" }, 0],
    ["ConcluidoEm2026EDeNovo_Conta", { midia: "livro", status: "concluido", primeiraConclusao: "2026-03-01T12:00:00.000Z" }, 1],
    ["ConcluidoEm2026ELendoDeNovo_NaoConta", { midia: "livro", status: "em_andamento", primeiraConclusao: "2026-03-01T12:00:00.000Z" }, 0],
    ["FilmeConcluidoEm2026_NaoConta", { midia: "filme", status: "concluido", primeiraConclusao: "2026-07-01T12:00:00.000Z" }, 0],
    ["NuncaConcluido_NaoConta", { midia: "livro", status: "quero", primeiraConclusao: null }, 0],
    ["MeiaNoiteDe1DeJaneiroEmSaoPaulo_Conta", { midia: "livro", status: "concluido", primeiraConclusao: "2026-01-01T03:00:00.000Z" }, 1],
    ["2359De31DeDezembroDe2025EmSaoPaulo_NaoConta", { midia: "livro", status: "concluido", primeiraConclusao: "2026-01-01T02:59:59.999Z" }, 0],
    ["2359De31DeDezembroDe2026EmSaoPaulo_Conta", { midia: "livro", status: "concluido", primeiraConclusao: "2027-01-01T02:59:59.999Z" }, 1],
    ["MeiaNoiteDe1DeJaneiroDe2027EmSaoPaulo_NaoConta", { midia: "livro", status: "concluido", primeiraConclusao: "2027-01-01T03:00:00.000Z" }, 0],
  ] as const)("andamentoDaMeta_%s", (_caso, item, esperado) => {
    // Act
    const andamento = andamentoDaMeta(LER_24_LIVROS_EM_2026, [item], EM_DEZEMBRO);

    // Assert
    expect(andamento.placar.atual).toBe(esperado);
  });
});

describe("andamentoDaMeta, completar", () => {
  it("andamentoDaMeta_30FilmesDe30_CompletadaNoTrigesimo", () => {
    // Arrange: a meta "Assistir 30 filmes" de 2026, com o 30º filme em 10/12
    const meta: MetaAnual = { ...LER_24_LIVROS_EM_2026, midia: "filme", quantidade: 30 };
    const filmes: ItemParaQuests[] = Array.from({ length: 29 }, (_, i) => ({
      midia: "filme",
      status: "concluido",
      primeiraConclusao: new Date(Date.parse("2026-02-01T12:00:00.000Z") + i * 86_400_000).toISOString(),
    }));
    filmes.push({ midia: "filme", status: "concluido", primeiraConclusao: "2026-12-10T20:00:00.000Z" });

    // Act
    const andamento = andamentoDaMeta(meta, filmes, EM_DEZEMBRO);

    // Assert
    expect(andamento).toEqual({ estado: "completada", placar: { atual: 30, meta: 30 }, completadaEm: "2026-12-10T20:00:00.000Z", recompensa: 7500 });
  });

  const ASSISTIR_3_FILMES: MetaAnual = { ...LER_24_LIVROS_EM_2026, midia: "filme", quantidade: 3 };
  const filme = (data: string): ItemParaQuests => ({ midia: "filme", status: "concluido", primeiraConclusao: data });

  it("andamentoDaMeta_2De3_Ativa", () => {
    // Act
    const andamento = andamentoDaMeta(ASSISTIR_3_FILMES, [filme("2026-03-01T12:00:00.000Z"), filme("2026-04-01T12:00:00.000Z")], EM_DEZEMBRO);

    // Assert
    expect(andamento).toMatchObject({ estado: "ativa", placar: { atual: 2, meta: 3 }, completadaEm: null });
  });

  it("andamentoDaMeta_4De3ForaDeOrdem_SegueContandoECompletaNoTerceiro", () => {
    // Arrange: a meta completada segue contando, e a data é a do 3º filme, não a do 4º
    const itens = [filme("2026-09-01T12:00:00.000Z"), filme("2026-03-01T12:00:00.000Z"), filme("2026-11-01T12:00:00.000Z"), filme("2026-05-01T12:00:00.000Z")];

    // Act
    const andamento = andamentoDaMeta(ASSISTIR_3_FILMES, itens, EM_DEZEMBRO);

    // Assert
    expect(andamento).toEqual({ estado: "completada", placar: { atual: 4, meta: 3 }, completadaEm: "2026-09-01T12:00:00.000Z", recompensa: 750 });
  });
});

describe("andamentoDaMeta, o fim do ano", () => {
  it("andamentoDaMeta_20De24Em1DeJaneiroDe2027_Falhou", () => {
    // Arrange: a meia-noite de 1º/1/2027 em São Paulo
    const itens = livrosConcluidosEm(...Array.from({ length: 20 }, (_, i) => new Date(Date.parse("2026-01-10T12:00:00.000Z") + i * 7 * 86_400_000).toISOString()));

    // Act
    const andamento = andamentoDaMeta(LER_24_LIVROS_EM_2026, itens, new Date("2027-01-01T03:00:00.000Z"));

    // Assert
    expect(andamento).toEqual({ estado: "falhou", placar: { atual: 20, meta: 24 }, completadaEm: null, recompensa: 18000 });
  });

  it.each([
    ["2359De31DeDezembro_Ativa", "2027-01-01T02:59:59.999Z", "ativa"],
    ["MeiaNoiteDe1DeJaneiro_Falhou", "2027-01-01T03:00:00.000Z", "falhou"],
    ["1msDepois_Falhou", "2027-01-01T03:00:00.001Z", "falhou"],
  ])("andamentoDaMeta_SemCompletar%s", (_caso, agora, esperado) => {
    // Act
    const andamento = andamentoDaMeta(LER_24_LIVROS_EM_2026, [], new Date(agora));

    // Assert
    expect(andamento.estado).toBe(esperado);
  });

  it("andamentoDaMeta_CompletadaDepoisDoFimDoAno_ContinuaCompletada", () => {
    // Arrange: 24 livros de 2026, vistos em 2027
    const itens = livrosConcluidosEm(...Array.from({ length: 24 }, (_, i) => new Date(Date.parse("2026-01-10T12:00:00.000Z") + i * 7 * 86_400_000).toISOString()));

    // Act
    const andamento = andamentoDaMeta(LER_24_LIVROS_EM_2026, itens, new Date("2027-03-01T12:00:00.000Z"));

    // Assert
    expect(andamento.estado).toBe("completada");
  });
});

describe("periodoDoAno", () => {
  it("periodoDoAno_2026EmSaoPaulo_DaMeiaNoiteDe1DeJaneiroAte2027", () => {
    // Act
    const periodo = periodoDoAno(2026, "America/Sao_Paulo");

    // Assert
    expect(periodo).toEqual({ comecaEm: "2026-01-01T03:00:00.000Z", terminaEm: "2027-01-01T03:00:00.000Z" });
  });

  it.each([
    ["UTC", "2026-01-01T00:00:00.000Z", "2027-01-01T00:00:00.000Z"],
    ["Asia/Tokyo", "2025-12-31T15:00:00.000Z", "2026-12-31T15:00:00.000Z"],
    // Em janeiro, Sydney está no horário de verão (+11).
    ["Australia/Sydney", "2025-12-31T13:00:00.000Z", "2026-12-31T13:00:00.000Z"],
    ["Asia/Kolkata", "2025-12-31T18:30:00.000Z", "2026-12-31T18:30:00.000Z"],
    ["America/St_Johns", "2026-01-01T03:30:00.000Z", "2027-01-01T03:30:00.000Z"],
    ["Pacific/Kiritimati", "2025-12-31T10:00:00.000Z", "2026-12-31T10:00:00.000Z"],
  ])("periodoDoAno_2026Em%s", (fuso, comecaEm, terminaEm) => {
    // Act
    const periodo = periodoDoAno(2026, fuso);

    // Assert
    expect(periodo).toEqual({ comecaEm, terminaEm });
  });

  // Em 1986, Lima entrou no horário de verão à meia-noite de 1º/1: o relógio foi das 23:59 de 31/12
  // (-5) direto para a 1h (-4). O ano começa no primeiro instante que já é 1º de janeiro.
  it("periodoDoAno_1986EmLima_ComecaNoPrimeiroInstanteDe1DeJaneiro", () => {
    // Act
    const periodo = periodoDoAno(1986, "America/Lima");

    // Assert
    expect(periodo.comecaEm).toBe("1986-01-01T05:00:00.000Z");
  });

  // Os outros fusos que mudaram de horário na virada do ano, de cada jeito.
  it.each([
    // Khandyga foi de +9 para +10 à meia-noite: o relógio pulou da meia-noite para a 1h.
    ["Asia/Khandyga", 2004, "2003-12-31T15:00:00.000Z"],
    // Manágua foi de -5 para -6 à meia-noite: o relógio voltou para as 23h de 31/12.
    ["America/Managua", 1997, "1997-01-01T06:00:00.000Z"],
    // São Tomé ainda estava em +1 à meia-noite; voltou para 0 às 2h de 1º/1.
    ["Africa/Sao_Tome", 2019, "2018-12-31T23:00:00.000Z"],
    // Kiritimati pulou o 31/12/1994 inteiro, de -10 para +14.
    ["Pacific/Kiritimati", 1995, "1994-12-31T10:00:00.000Z"],
    // Matamoros trocou a hora local (-6:30) por -6 à meia-noite: o relógio voltou meia hora, e os
    // dois palpites da conta já são 1º de janeiro; vale o primeiro.
    ["America/Matamoros", 1922, "1922-01-01T06:00:00.000Z"],
  ])("periodoDoAno_%sEm%i_ComecaNoPrimeiroInstanteDe1DeJaneiro", (fuso, ano, comecaEm) => {
    // Act
    const periodo = periodoDoAno(ano, fuso);

    // Assert
    expect(periodo.comecaEm).toBe(comecaEm);
  });
});

describe("concluidosNoAno", () => {
  it("concluidosNoAno_DoisLivrosDe2026EUmDe2025_Dois", () => {
    // Arrange
    const itens = livrosConcluidosEm("2026-02-01T12:00:00.000Z", "2025-02-01T12:00:00.000Z", "2026-08-01T12:00:00.000Z");

    // Act
    const quantos = concluidosNoAno({ midia: "livro", ...periodoDoAno(2026, "America/Sao_Paulo") }, itens);

    // Assert
    expect(quantos).toBe(2);
  });
});

// O cenário "Desfazer uma meta completada": o estado sai dos itens de agora.
describe("andamentoDaMeta, desfazer", () => {
  const ASSISTIR_2_FILMES: MetaAnual = { ...LER_24_LIVROS_EM_2026, midia: "filme", quantidade: 2 };
  const MATRIX: ItemParaQuests = { midia: "filme", status: "concluido", primeiraConclusao: "2026-12-10T20:00:00.000Z" };
  const DUNA: ItemParaQuests = { midia: "filme", status: "concluido", primeiraConclusao: "2026-05-01T20:00:00.000Z" };

  it.each([
    ["Completada", [DUNA, MATRIX], "completada", 2],
    ["MatrixDesmarcado_VoltaAAtiva", [DUNA, { ...MATRIX, status: "em_andamento" }], "ativa", 1],
    ["MatrixForaDoBacklog_VoltaAAtiva", [DUNA], "ativa", 1],
    ["OutroFilmeDe2026_CompletaDeNovo", [DUNA, { ...MATRIX, status: "em_andamento" }, { ...MATRIX, primeiraConclusao: "2026-12-11T12:00:00.000Z" }], "completada", 2],
  ] as const)("andamentoDaMeta_%s", (_caso, itens, estado, atual) => {
    // Act
    const andamento = andamentoDaMeta(ASSISTIR_2_FILMES, itens, EM_DEZEMBRO);

    // Assert
    expect(andamento).toMatchObject({ estado, placar: { atual, meta: 2 } });
  });
});

// O Esquema "A pergunta de desmarcar conta o XP das quests e da meta que seriam desfeitas".
describe("xpQueAMetaPerde", () => {
  const ASSISTIR_2_FILMES: MetaAnual = { ...LER_24_LIVROS_EM_2026, midia: "filme", quantidade: 2 };
  const MATRIX: ItemParaQuests = { midia: "filme", status: "concluido", primeiraConclusao: "2026-12-10T20:00:00.000Z" };
  const DUNA: ItemParaQuests = { midia: "filme", status: "concluido", primeiraConclusao: "2026-05-01T20:00:00.000Z" };
  const MATRIX_DESMARCADO: ItemParaQuests = { ...MATRIX, status: "em_andamento" };

  it("xpQueAMetaPerde_DesmarcarOFilmeQueCompletou_500", () => {
    // Act
    const perde = xpQueAMetaPerde(ASSISTIR_2_FILMES, [DUNA, MATRIX], [DUNA, MATRIX_DESMARCADO], EM_DEZEMBRO);

    // Assert
    expect(perde).toBe(500);
  });

  const FILME_DE_JUNHO: ItemParaQuests = { midia: "filme", status: "concluido", primeiraConclusao: "2026-06-01T20:00:00.000Z" };
  it.each([
    ["MetaAindaAtiva_0", [MATRIX], [MATRIX_DESMARCADO], EM_DEZEMBRO, 0],
    ["MetaEm3De2_ContinuaCompletada_0", [DUNA, FILME_DE_JUNHO, MATRIX], [DUNA, FILME_DE_JUNHO, MATRIX_DESMARCADO], EM_DEZEMBRO, 0],
    ["TirarDoBacklog_500", [DUNA, MATRIX], [DUNA], EM_DEZEMBRO, 500],
    ["DepoisDoFimDoAno_500", [DUNA, MATRIX], [DUNA, MATRIX_DESMARCADO], new Date("2027-03-01T12:00:00.000Z"), 500],
    ["FilmeDeOutroAno_0", [DUNA, MATRIX, { ...MATRIX, primeiraConclusao: "2025-06-01T12:00:00.000Z" }], [DUNA, MATRIX, { ...MATRIX, primeiraConclusao: "2025-06-01T12:00:00.000Z", status: "em_andamento" }], EM_DEZEMBRO, 0],
  ] as const)("xpQueAMetaPerde_%s", (_caso, antes, depois, agora, esperado) => {
    // Act
    const perde = xpQueAMetaPerde(ASSISTIR_2_FILMES, antes, depois, agora);

    // Assert
    expect(perde).toBe(esperado);
  });
});
