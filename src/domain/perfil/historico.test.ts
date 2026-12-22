import { describe, expect, it } from "vitest";
import { xpParaAlcancarNivel } from "../progressao/nivel";
import { marcosDasObras, niveisAlcancados, nomeDoDia, passaNoFiltro, porDia, recortar, FILTROS_DO_HISTORICO, type ItemDoHistorico } from "./historico";

// docs/features/ql-13-perfil.feature, fatia 8: "O que entra", "O que o app deu fica no dia em que deu" e "Desfazer".
const dia = (n: number) => `2026-12-${String(n).padStart(2, "0")}T15:00:00+00:00`;
const N2 = xpParaAlcancarNivel(2);
const N3 = xpParaAlcancarNivel(3);

describe("niveisAlcancados", () => {
  it.each([
    ["sem XP, o nível 1 não é um marco", [], []],
    ["um XP abaixo do nível 2", [{ xp: N2 - 1, em: dia(1) }], []],
    ["o XP exato do nível 2", [{ xp: N2, em: dia(1) }], [{ nivel: 2, em: dia(1) }]],
    ["um nível em cada dia", [{ xp: N2, em: dia(1) }, { xp: N3 - N2, em: dia(4) }], [{ nivel: 2, em: dia(1) }, { nivel: 3, em: dia(4) }]],
    ["duas parcelas da mesma ação, dois níveis: só o mais alto", [{ xp: N2, em: dia(1) }, { xp: N3 - N2, em: dia(1) }], [{ nivel: 3, em: dia(1) }]],
    ["uma parcela que pula um nível", [{ xp: N3, em: dia(1) }], [{ nivel: 3, em: dia(1) }]],
    ["desfazer tira o nível", [{ xp: N2, em: dia(1) }, { xp: -1, em: dia(2) }], []],
    ["desfazer o de cima mostra o de baixo, no dia dele", [{ xp: N3, em: dia(1) }, { xp: -(N3 - N2), em: dia(2) }], [{ nivel: 2, em: dia(1) }]],
    ["voltar ao nível conta o dia da volta", [{ xp: N2, em: dia(1) }, { xp: -1, em: dia(2) }, { xp: 1, em: dia(5) }], [{ nivel: 2, em: dia(5) }]],
    ["o estorno e o ganho na mesma ação não mudam o dia", [{ xp: N2, em: dia(1) }, { xp: -1, em: dia(3) }, { xp: 1, em: dia(3) }], [{ nivel: 2, em: dia(1) }]],
    ["fora de ordem", [{ xp: N3 - N2, em: dia(4) }, { xp: N2, em: dia(1) }], [{ nivel: 2, em: dia(1) }, { nivel: 3, em: dia(4) }]],
  ])("niveisAlcancados_%s", (_, parcelas, esperados) => {
    // Act + Assert
    expect(niveisAlcancados(parcelas)).toEqual(esperados);
  });
});

describe("marcosDasObras", () => {
  const FUSO = "America/Sao_Paulo";
  const filme = (mudancas: Partial<ItemDoHistorico> = {}): ItemDoHistorico => ({
    id: "tmdb-1", status: "concluido", statusDesde: "2026-12-22T15:00:00Z", dataDoStatus: null, nota: null, avaliadoEm: null, ...mudancas,
  });
  const obra = { tipo: "obra", id: "tmdb-1", dia: "2026-12-22", em: "2026-12-22T15:00:00Z", nota: null };

  it.each<[string, ItemDoHistorico, object[]]>([
    ["sem mudar a data, a conclusão fica no dia do registro", filme(), [obra]],
    ["às 23h em São Paulo ainda é o mesmo dia", filme({ statusDesde: "2026-12-23T02:00:00Z" }), [{ ...obra, em: "2026-12-23T02:00:00Z" }]],
    ["com a data mudada, ela vai para o dia que a pessoa disse, sem hora", filme({ dataDoStatus: "2019-03-10" }), [{ ...obra, dia: "2019-03-10", em: null }]],
    ["com a data escolhida igual à do registro, a hora continua", filme({ dataDoStatus: "2026-12-22" }), [obra]],
    ["a nota do mesmo dia entra na conclusão", filme({ nota: 9, avaliadoEm: "2026-12-22T20:00:00Z" }), [{ ...obra, nota: 9 }]],
    ["a nota de outro dia é outra linha", filme({ nota: 9, avaliadoEm: "2026-12-23T20:00:00Z" }), [obra, { tipo: "nota", id: "tmdb-1", dia: "2026-12-23", em: "2026-12-23T20:00:00Z", nota: 9 }]],
    ["o dia da nota também é o do fuso", filme({ nota: 9, avaliadoEm: "2026-12-23T02:00:00Z" }), [{ ...obra, nota: 9 }]],
    ["com a data mudada, a nota de hoje fica em hoje", filme({ dataDoStatus: "2019-03-10", nota: 9, avaliadoEm: "2026-12-22T20:00:00Z" }), [{ ...obra, dia: "2019-03-10", em: null }, { tipo: "nota", id: "tmdb-1", dia: "2026-12-22", em: "2026-12-22T20:00:00Z", nota: 9 }]],
    ["na lista não é um marco", filme({ status: "quero" }), []],
    ["em andamento não é um marco", filme({ status: "em_andamento" }), []],
    ["pausada não é um marco", filme({ status: "pausado" }), []],
    ["abandonada não é um marco", filme({ status: "abandonado" }), []],
  ])("marcosDasObras_%s", (_, item, esperados) => {
    // Act + Assert
    expect(marcosDasObras([item], FUSO)).toEqual(esperados);
  });
});

describe("porDia", () => {
  const linha = (nome: string, dia: string, em: string | null) => ({ nome, dia, em });
  const nomes = (dias: { dia: string; linhas: { nome: string }[] }[]) => dias.map(({ dia, linhas }) => [dia, ...linhas.map(({ nome }) => nome)]);

  it("porDia_SemNenhumaLinha_NenhumDia", () => {
    // Act + Assert
    expect(porDia([])).toEqual([]);
  });

  it("porDia_DiasMisturados_DoMaisRecenteAoMaisAntigo", () => {
    // Arrange
    const linhas = [linha("a", "2019-03-10", null), linha("b", "2026-12-22", "2026-12-22T15:00:00Z"), linha("c", "2026-12-21", "2026-12-21T15:00:00Z")];

    // Act + Assert
    expect(nomes(porDia(linhas))).toEqual([["2026-12-22", "b"], ["2026-12-21", "c"], ["2019-03-10", "a"]]);
  });

  it("porDia_NoMesmoDia_OMaisRecentePrimeiroEOSemHoraPorUltimo", () => {
    // Arrange: o banco e o app escrevem o mesmo instante de jeitos diferentes
    const linhas = [linha("sem hora", "2026-12-22", null), linha("cedo", "2026-12-22", "2026-12-22T09:00:00+00:00"), linha("tarde", "2026-12-22", "2026-12-22T07:00:00-03:00")];

    // Act + Assert
    expect(nomes(porDia(linhas))).toEqual([["2026-12-22", "tarde", "cedo", "sem hora"]]);
  });

  it("porDia_NoMesmoInstante_MantemAOrdemDada", () => {
    // Arrange: a obra, a quest e o nível da mesma ação
    const em = "2026-12-22T15:00:00Z";
    const linhas = ["obra", "quest", "nivel"].map((nome) => linha(nome, "2026-12-22", em));

    // Act + Assert
    expect(nomes(porDia(linhas))).toEqual([["2026-12-22", "obra", "quest", "nivel"]]);
  });
});

describe("passaNoFiltro", () => {
  // Em quais filtros cada linha aparece: a tabela de "Os filtros".
  it.each([
    ["uma conclusão sem nota", { tipo: "obra", nota: null }, ["tudo", "obras"]],
    ["uma conclusão com a nota", { tipo: "obra", nota: 1 }, ["tudo", "obras", "notas"]],
    ["o que a pessoa viu de novo", { tipo: "de_novo" }, ["tudo", "obras"]],
    ["uma nota", { tipo: "nota", nota: 9 }, ["tudo", "notas"]],
    ["uma conquista", { tipo: "conquista" }, ["tudo", "conquistas"]],
    ["um nível", { tipo: "nivel" }, ["tudo", "niveis"]],
    ["uma quest", { tipo: "quest" }, ["tudo", "metas"]],
    ["uma meta", { tipo: "meta" }, ["tudo", "metas"]],
    ["a entrada no Quest Log", { tipo: "entrada" }, ["tudo"]],
  ] as const)("passaNoFiltro_%s", (_, linha, esperados) => {
    // Act
    const filtros = FILTROS_DO_HISTORICO.filter((filtro) => passaNoFiltro(linha, filtro));

    // Assert
    expect(filtros).toEqual(esperados);
  });
});

describe("nomeDoDia", () => {
  // 1h30 da manhã de 1º de março em UTC ainda é 28 de fevereiro em São Paulo.
  const relogio = { agora: new Date("2026-03-01T01:30:00Z"), fuso: "America/Sao_Paulo" };

  it.each([
    ["2026-02-28", relogio, "Hoje"],
    ["2026-02-27", relogio, "Ontem"],
    ["2026-02-26", relogio, "26 de fevereiro"],
    ["2025-02-28", relogio, "28 de fevereiro de 2025"],
    ["2025-12-31", { ...relogio, agora: new Date("2026-01-01T15:00:00Z") }, "Ontem"],
  ])("nomeDoDia_%s", (dia, quando, esperado) => {
    // Act + Assert
    expect(nomeDoDia(dia, quando)).toBe(esperado);
  });
});

describe("recortar", () => {
  const linha = (tipo: "obra" | "nota" | "nivel", nota: number | null = null) => ({ tipo, nota });
  const dias = [
    { dia: "2026-12-22", nome: "Hoje", linhas: [linha("nivel"), linha("obra", 9)] },
    { dia: "2026-12-21", nome: "Ontem", linhas: [linha("nivel")] },
    { dia: "2026-12-10", nome: "10 de dezembro", linhas: [linha("obra"), linha("nota", 8), linha("obra")] },
  ];

  it.each([
    ["todas cabem, com folga", "tudo", 7, [2, 1, 3], 0],
    ["o número exato", "tudo", 6, [2, 1, 3], 0],
    ["uma a menos: o último dia fica pela metade", "tudo", 5, [2, 1, 2], 1],
    ["o corte entre dois dias não deixa um dia vazio", "tudo", 3, [2, 1], 3],
    ["com filtro, o dia sem nenhuma linha some", "obras", 7, [1, 2], 0],
    ["o limite conta só as do filtro", "obras", 1, [1], 2],
    ["um filtro sem nada", "conquistas", 7, [], 0],
  ] as const)("recortar_%s", (_, filtro, quantas, porDia, resto) => {
    // Act
    const recorte = recortar(dias, filtro, quantas);

    // Assert
    expect(recorte.dias.map(({ linhas }) => linhas.length)).toEqual(porDia);
    expect(recorte.resto).toBe(resto);
  });

  it("recortar_ComFiltro_GuardaONomeDoDia", () => {
    // Act + Assert
    expect(recortar(dias, "notas", 7).dias).toEqual([
      { dia: "2026-12-22", nome: "Hoje", linhas: [linha("obra", 9)] },
      { dia: "2026-12-10", nome: "10 de dezembro", linhas: [linha("nota", 8)] },
    ]);
  });
});
