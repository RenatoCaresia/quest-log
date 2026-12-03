import { describe, expect, it } from "vitest";
import livrosDuna from "../../../../tests/fixtures/openlibrary/livros-duna.json";
import { converterLivrosDaOpenLibrary } from "./openlibrary";

// As respostas reais estão em tests/fixtures/openlibrary.
describe("converterLivrosDaOpenLibrary", () => {
  it("converterLivrosDaOpenLibrary_Duna_ViraUmResultadoCompleto", () => {
    // Arrange: o segundo livro da resposta é o Duna do Frank Herbert
    const resposta = livrosDuna;

    // Act
    const segundo = converterLivrosDaOpenLibrary(resposta)[1];

    // Assert
    expect(segundo).toEqual({
      id: "ol-OL893414W",
      midia: "livro",
      titulo: "Dune",
      tituloOriginal: null,
      ano: 1965,
      autoria: "Frank Herbert",
      capa: "https://covers.openlibrary.org/b/id/11481354-M.jpg",
      nota: 4.3,
    });
  });
});
