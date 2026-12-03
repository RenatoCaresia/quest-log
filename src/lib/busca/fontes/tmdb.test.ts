import { describe, expect, it } from "vitest";
import filmesDuna from "../../../../tests/fixtures/tmdb/filmes-duna.json";
import { converterFilmesDoTmdb } from "./tmdb";

// As respostas reais estão em tests/fixtures/tmdb (gravadas com npm run respostas:gravar).
describe("converterFilmesDoTmdb", () => {
  it("converterFilmesDoTmdb_Duna2021_ViraUmResultadoCompleto", () => {
    // Arrange
    const resposta = filmesDuna;

    // Act
    const [primeiro] = converterFilmesDoTmdb(resposta);

    // Assert
    expect(primeiro).toEqual({
      id: "tmdb-filme-438631",
      midia: "filme",
      titulo: "Duna",
      tituloOriginal: "Dune",
      ano: 2021,
      autoria: null,
      capa: "https://image.tmdb.org/t/p/w342/uzERcfV2rSHNhW5eViQiO9hNiA7.jpg",
      nota: 3.9,
    });
  });
});
