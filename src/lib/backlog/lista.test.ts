import { describe, expect, it } from "vitest";
import { itemDaLinha, rotuloDoItem, type LinhaDoBacklog } from "./lista";

const LINHA: LinhaDoBacklog = {
  id_na_fonte: "ol-OL893415W",
  midia: "livro",
  titulo: "Duna",
  titulo_original: "Dune",
  ano: 1965,
  autoria: "Frank Herbert",
  capa: "https://covers.openlibrary.org/b/id/12345-M.jpg",
  status: "em_andamento",
  adicionado_em: "2026-12-04T01:30:00+00:00",
  status_desde: "2026-12-05T13:00:00+00:00",
  data_do_status: "2024-03-03",
  nota: null,
  favorito: true,
  pagina: 120,
  total_de_paginas: 352,
  temporada: null,
  episodio: null,
  episodios_por_temporada: null,
};

describe("itemDaLinha", () => {
  it("itemDaLinha_LivroDunaFavoritoLendo_ViraItemDoAppComDesdeQuandoNotaEFavorito", () => {
    // Act
    const item = itemDaLinha(LINHA);

    // Assert
    expect(item).toEqual({
      id: "ol-OL893415W",
      midia: "livro",
      titulo: "Duna",
      tituloOriginal: "Dune",
      ano: 1965,
      autoria: "Frank Herbert",
      capa: "https://covers.openlibrary.org/b/id/12345-M.jpg",
      status: "em_andamento",
      adicionadoEm: "2026-12-04T01:30:00+00:00",
      statusDesde: "2026-12-05T13:00:00+00:00",
      dataDoStatus: "2024-03-03",
      nota: null,
      favorito: true,
      progresso: { midia: "livro", pagina: 120, totalDePaginas: 352 },
    });
  });
});

describe("rotuloDoItem", () => {
  it("rotuloDoItem_LivroDunaLendo_DizTudoComOStatusDaMidia", () => {
    // Act
    const rotulo = rotuloDoItem({ ...itemDaLinha(LINHA), favorito: false });

    // Assert
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Lendo, Página 120 de 352");
  });
});

describe("rotuloDoItem, com a data", () => {
  it("rotuloDoItem_ComOStatusEAData_LeOMesmoQueOCardMostra", () => {
    // Arrange: o texto que o card mostra, já no fuso de quem usa (QL-04)
    const status = "Lendo · desde 12 de novembro";

    // Act
    const rotulo = rotuloDoItem({ ...itemDaLinha(LINHA), favorito: false }, status);

    // Assert
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Lendo · desde 12 de novembro, Página 120 de 352");
  });
});

describe("rotuloDoItem, com nota e favorito", () => {
  it("rotuloDoItem_ConcluidoComNota9_DizANota", () => {
    // Arrange: a nota aparece no card, então o leitor de tela também lê (QL-04)
    const item = { ...itemDaLinha(LINHA), status: "concluido" as const, nota: 9, favorito: false };

    // Act
    const rotulo = rotuloDoItem(item, "Concluído · em 28 de novembro");

    // Assert
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Concluído · em 28 de novembro, nota 4 estrelas e meia");
  });

  it("rotuloDoItem_Favorito_DizQueEFavorito", () => {
    // Arrange
    const item = { ...itemDaLinha(LINHA), favorito: true };

    // Act
    const rotulo = rotuloDoItem(item, "Lendo · desde 12 de novembro");

    // Assert
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Lendo · desde 12 de novembro, Página 120 de 352, favorito");
  });
});

// O progresso de cada mídia (QL-10): só livros e séries têm progresso.
describe("itemDaLinha, o progresso", () => {
  const SEM_PROGRESSO = { pagina: null, total_de_paginas: null, temporada: null, episodio: null, episodios_por_temporada: null };

  it.each<[string, Partial<LinhaDoBacklog>, ReturnType<typeof itemDaLinha>["progresso"]]>([
    ["SerieEmT2E5", { midia: "serie", temporada: 2, episodio: 5, episodios_por_temporada: [10, 8] }, { midia: "serie", onde: { temporada: 2, episodio: 5 }, episodios: [10, 8] }],
    ["SerieSemProgresso", { midia: "serie", episodios_por_temporada: [10, 8] }, { midia: "serie", onde: null, episodios: [10, 8] }],
    ["SerieSemOsEpisodiosDoTmdb", { midia: "serie" }, { midia: "serie", onde: null, episodios: [] }],
    ["LivroSemOTotal", { midia: "livro", pagina: 40 }, { midia: "livro", pagina: 40, totalDePaginas: null }],
    ["Filme", { midia: "filme" }, null],
    ["Jogo", { midia: "jogo" }, null],
  ])("itemDaLinha_%s_OProgressoDaMidia", (_cenario, colunas, esperado) => {
    // Arrange
    const linha = { ...LINHA, ...SEM_PROGRESSO, ...colunas };

    // Act
    const { progresso } = itemDaLinha(linha);

    // Assert
    expect(progresso).toEqual(esperado);
  });
});

// A série no card do Backlog mostra o que ver agora, como o Início (decidido em 09/12/2026).
describe("rotuloDoItem, a série", () => {
  it("rotuloDoItem_SerieEmT2E5_LeOProximoEpisodio", () => {
    // Arrange
    const serie: LinhaDoBacklog = {
      ...LINHA,
      id_na_fonte: "tmdb-serie-90228",
      midia: "serie",
      titulo: "Duna: A Profecia",
      favorito: false,
      pagina: null,
      total_de_paginas: null,
      temporada: 2,
      episodio: 5,
      episodios_por_temporada: [10, 8],
    };

    // Act
    const rotulo = rotuloDoItem(itemDaLinha(serie));

    // Assert
    expect(rotulo).toMatch(/, Assistindo, Próximo: T2 E6$/);
  });
});
