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
    });
  });
});

describe("rotuloDoItem", () => {
  it("rotuloDoItem_LivroDunaLendo_DizTudoComOStatusDaMidia", () => {
    // Act
    const rotulo = rotuloDoItem(itemDaLinha(LINHA));

    // Assert
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Lendo");
  });
});

describe("rotuloDoItem, com a data", () => {
  it("rotuloDoItem_ComOStatusEAData_LeOMesmoQueOCardMostra", () => {
    // Arrange: o texto que o card mostra, já no fuso de quem usa (QL-04)
    const status = "Lendo · desde 12 de novembro";

    // Act
    const rotulo = rotuloDoItem(itemDaLinha(LINHA), status);

    // Assert
    expect(rotulo).toBe("Duna, livro, Frank Herbert · 1965, Lendo · desde 12 de novembro");
  });
});
