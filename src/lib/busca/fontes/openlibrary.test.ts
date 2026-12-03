import { describe, expect, it } from "vitest";
import buscaVazia from "../../../../tests/fixtures/openlibrary/busca-vazia.json";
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

  // Livros da resposta real com campos faltando ou com poucas avaliações.
  it.each([
    [0, { autoria: "Brian Herbert", nota: 3.8 }],
    [3, { titulo: "DUNA", nota: null }],
    [8, { nota: null }],
    [9, { capa: null, nota: null }],
  ])("converterLivrosDaOpenLibrary_Livro%i_%j", (posicao, esperado) => {
    // Act
    const livro = converterLivrosDaOpenLibrary(livrosDuna)[posicao];

    // Assert
    expect(livro).toMatchObject(esperado);
  });

  it("converterLivrosDaOpenLibrary_BuscaVazia_NenhumResultado", () => {
    // Arrange: a resposta vazia do spike S0-08
    const resposta = buscaVazia;

    // Act
    const resultados = converterLivrosDaOpenLibrary(resposta);

    // Assert
    expect(resultados).toEqual([]);
  });
});
