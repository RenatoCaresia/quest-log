import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import type { Midia } from "@/lib/busca/resultado";
import { arranjoDoInicio, cardDoInicio, linhaQueSeOuve, linhaQueSeVe, retomadaNoCard, rotuloDoCardDoInicio, type ArranjoDoInicio, type CardDoInicio, type RetomadaNoCard } from "./tela";

const serie = (onde: { temporada: number; episodio: number } | null, episodios = [9, 10]): ProgressoDoItem => ({ midia: "serie", onde, episodios });
const livro = (pagina: number | null, totalDePaginas: number | null): ProgressoDoItem => ({ midia: "livro", pagina, totalDePaginas });
const item = (midia: Midia, progresso: ProgressoDoItem | null, status: StatusDoItem = "em_andamento") => ({ midia, status, progresso });

// Uma linha por exemplo de "O que o card mostra" (docs/features/ql-08-inicio-e-perfil.feature).
describe("cardDoInicio", () => {
  it.each<[string, ReturnType<typeof item>, CardDoInicio]>([
    [
      "SerieEmT1E3_ProximoEmDestaqueUltimoVistoEmbaixoEBarra",
      item("serie", serie({ temporada: 1, episodio: 3 })),
      { destaque: { rotulo: "Próximo", texto: "T1 E4" }, abaixo: { rotulo: "Último visto", texto: "T1 E3" }, barra: 15 },
    ],
    [
      "SerieSemEpisodio_ProximoT1E1ENenhumMarcado",
      item("serie", serie(null)),
      { destaque: { rotulo: "Próximo", texto: "T1 E1" }, abaixo: { rotulo: null, texto: "Nenhum episódio marcado" }, barra: null },
    ],
    [
      "SerieNoUltimo_VoceViuOUltimoEUltimoVisto",
      item("serie", serie({ temporada: 2, episodio: 10 })),
      { destaque: { rotulo: null, texto: "Você viu o último episódio" }, abaixo: { rotulo: "Último visto", texto: "T2 E10" }, barra: 100 },
    ],
    [
      "SerieNoFimDaTemporada_ProximoNaSeguinte",
      item("serie", serie({ temporada: 1, episodio: 9 })),
      { destaque: { rotulo: "Próximo", texto: "T2 E1" }, abaixo: { rotulo: "Último visto", texto: "T1 E9" }, barra: 47 },
    ],
    [
      "SerieSemOsEpisodiosDoTmdb_SoOUltimoVistoSemBarra",
      item("serie", serie({ temporada: 1, episodio: 3 }, [])),
      { destaque: { rotulo: "Último visto", texto: "T1 E3" }, abaixo: null, barra: null },
    ],
    ["LivroComOTotal_PaginaEBarra", item("livro", livro(120, 605)), { destaque: { rotulo: null, texto: "Página 120 de 605" }, abaixo: null, barra: 19 }],
    ["LivroSemOTotal_SemBarra", item("livro", livro(40, null)), { destaque: { rotulo: null, texto: "Página 40" }, abaixo: null, barra: null }],
    ["LivroSemPagina_NenhumaPaginaSemBarra", item("livro", livro(null, 605)), { destaque: { rotulo: null, texto: "Nenhuma página registrada" }, abaixo: null, barra: null }],
    ["Jogo_Jogando", item("jogo", null), { destaque: { rotulo: null, texto: "Jogando" }, abaixo: null, barra: null }],
    ["Filme_Assistindo", item("filme", null), { destaque: { rotulo: null, texto: "Assistindo" }, abaixo: null, barra: null }],
  ])("cardDoInicio_%s", (_cenario, doItem, esperado) => {
    // Act
    const card = cardDoInicio(doItem);

    // Assert
    expect(card).toEqual(esperado);
  });
});

// O ponto de retomada no card do Backlog (#115).
describe("retomadaNoCard", () => {
  it.each<[string, ProgressoDoItem | null, RetomadaNoCard | null]>([
    [
      "SerieEmT1E3_UltimoVistoProximoEBarra",
      serie({ temporada: 1, episodio: 3 }),
      { linhas: [{ rotulo: "Último visto", texto: "T1 E3" }, { rotulo: "Próximo", texto: "T1 E4" }], barra: 15 },
    ],
    [
      "SerieSemEpisodio_NenhumMarcadoEProximoT1E1",
      serie(null),
      { linhas: [{ rotulo: null, texto: "Nenhum episódio marcado" }, { rotulo: "Próximo", texto: "T1 E1" }], barra: null },
    ],
    [
      "SerieNoUltimo_VoceViuOUltimo",
      serie({ temporada: 2, episodio: 10 }),
      { linhas: [{ rotulo: "Último visto", texto: "T2 E10" }, { rotulo: null, texto: "Você viu o último episódio" }], barra: 100 },
    ],
    [
      "SerieNoFimDaTemporada_ProximoNaSeguinte",
      serie({ temporada: 1, episodio: 9 }),
      { linhas: [{ rotulo: "Último visto", texto: "T1 E9" }, { rotulo: "Próximo", texto: "T2 E1" }], barra: 47 },
    ],
    [
      "SerieSemOsEpisodiosDoTmdb_SemProximoESemBarra",
      serie({ temporada: 1, episodio: 3 }, []),
      { linhas: [{ rotulo: "Último visto", texto: "T1 E3" }], barra: null },
    ],
    ["LivroComOTotal_PaginaEBarra", livro(120, 605), { linhas: [{ rotulo: null, texto: "Página 120 de 605" }], barra: 19 }],
    ["LivroSemOTotal_SemBarra", livro(40, null), { linhas: [{ rotulo: null, texto: "Página 40" }], barra: null }],
    ["LivroSemPagina_NenhumaPaginaSemBarra", livro(null, 605), { linhas: [{ rotulo: null, texto: "Nenhuma página registrada" }], barra: null }],
    ["JogoOuFilme_Nada", null, null],
  ])("retomadaNoCard_%s", (_cenario, progresso, esperado) => {
    // Act
    const retomada = retomadaNoCard(progresso);

    // Assert
    expect(retomada).toEqual(esperado);
  });
});

describe("linhaQueSeVe e linhaQueSeOuve", () => {
  it.each([
    ["Último visto", "T1 E3", "Último visto · T1 E3", "Último visto: T1 E3"],
    [null, "Página 40", "Página 40", "Página 40"],
  ])("linha_Rotulo%s_PontoNaTelaEDoisPontosNaVoz", (rotulo, texto, seVe, seOuve) => {
    // Act
    const linha = { rotulo, texto };

    // Assert
    expect(linhaQueSeVe(linha)).toBe(seVe);
    expect(linhaQueSeOuve(linha)).toBe(seOuve);
  });
});

describe("rotuloDoCardDoInicio", () => {
  it("rotuloDoCardDoInicio_SerieEmT1E3_TituloMidiaEOQueSeVe", () => {
    // Act
    const rotulo = rotuloDoCardDoInicio("Ruptura", "Série", cardDoInicio(item("serie", serie({ temporada: 1, episodio: 3 }))));

    // Assert
    expect(rotulo).toBe("Ruptura, Série, Próximo: T1 E4, Último visto: T1 E3");
  });

  it("rotuloDoCardDoInicio_Jogo_TituloMidiaEStatus", () => {
    // Act
    const rotulo = rotuloDoCardDoInicio("Hollow Knight", "Jogo", cardDoInicio(item("jogo", null)));

    // Assert
    expect(rotulo).toBe("Hollow Knight, Jogo, Jogando");
  });
});

// Onde as quests e o resumo ficam no computador (o Início em lista, decidido em 14/12/2026).
// No celular, a ordem é sempre a mesma: em andamento, quests, nível e resumo.
describe("arranjoDoInicio", () => {
  it.each<[number, number, ArranjoDoInicio]>([
    [0, 0, { quests: "principal", resumoNoNivel: false }],
    [0, 2, { quests: "principal", resumoNoNivel: false }],
    [1, 1, { quests: "principal", resumoNoNivel: false }],
    [1, 3, { quests: "principal", resumoNoNivel: false }],
    [2, 0, { quests: "principal", resumoNoNivel: false }],
    [2, 1, { quests: "lateral", resumoNoNivel: true }],
    [2, 2, { quests: "principal", resumoNoNivel: false }],
    [2, 3, { quests: "lateral", resumoNoNivel: true }],
    [3, 1, { quests: "lateral", resumoNoNivel: true }],
    [3, 2, { quests: "lateral", resumoNoNivel: true }],
    [4, 0, { quests: "principal", resumoNoNivel: false }],
    [4, 1, { quests: "lateral", resumoNoNivel: false }],
    [4, 2, { quests: "lateral", resumoNoNivel: true }],
    [4, 3, { quests: "lateral", resumoNoNivel: false }],
  ])("arranjoDoInicio_%iCardsE%iQuests_OArranjoDoModelo", (cards, quests, esperado) => {
    // Act
    const arranjo = arranjoDoInicio(cards, quests);

    // Assert
    expect(arranjo).toEqual(esperado);
  });
});
