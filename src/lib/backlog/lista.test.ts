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
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Lendo");
  });
});

describe("rotuloDoItem, com a data", () => {
  it("rotuloDoItem_ComOStatusEAData_LeOMesmoQueOCardMostra", () => {
    // Arrange: o texto que o card mostra, já no fuso de quem usa (QL-04)
    const status = "Lendo · desde 12 de novembro";

    // Act
    const rotulo = rotuloDoItem({ ...itemDaLinha(LINHA), favorito: false }, status);

    // Assert
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Lendo · desde 12 de novembro");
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
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Lendo · desde 12 de novembro, favorito");
  });
});
