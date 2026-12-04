import { describe, expect, it } from "vitest";
import { itemDaLinha, type LinhaDoBacklog } from "./lista";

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
};

describe("itemDaLinha", () => {
  it("itemDaLinha_LivroDuna_ViraItemDoApp", () => {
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
    });
  });
});
