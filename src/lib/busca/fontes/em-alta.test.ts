import { describe, expect, it } from "vitest";
import filmesEmAlta from "../../../../tests/fixtures/tmdb/em-alta-filmes.json";
import seriesEmAlta from "../../../../tests/fixtures/tmdb/em-alta-series.json";
import { converterFilmesEmAltaDoTmdb, converterSeriesEmAltaDoTmdb } from "./tmdb";

// O que está em alta na busca vazia (QL-11, docs/features/ql-11-em-alta.feature), com as
// respostas reais gravadas em tests/fixtures (npm run respostas:gravar -- em-alta).
describe("converterFilmesEmAltaDoTmdb", () => {
  it("converterFilmesEmAltaDoTmdb_RespostaRealDaSemana_OsCincoPrimeirosNaOrdem", () => {
    // Arrange
    const resposta = filmesEmAlta;

    // Act
    const filmes = converterFilmesEmAltaDoTmdb(resposta);

    // Assert: os 5 primeiros da semana, sem a regra das palavras buscadas
    expect(filmes.map((filme) => filme.titulo)).toEqual([
      "Vingadores: Doutor Destino",
      "Cara-de-Barro",
      "Duna: Parte Três",
      "Missão Resgate de Natal",
      "Como Roubar um Banco",
    ]);
    expect(filmes[1]).toEqual({
      id: "tmdb-filme-1400940",
      midia: "filme",
      titulo: "Cara-de-Barro",
      tituloOriginal: "Clayface",
      ano: 2026,
      autoria: null,
      capa: "https://image.tmdb.org/t/p/w342/fkZHzhSdw7Du19Uju2pHgTVUAJB.jpg",
      nota: 3.9,
    });
  });
});

describe("converterSeriesEmAltaDoTmdb", () => {
  it("converterSeriesEmAltaDoTmdb_RespostaRealDaSemana_OsCincoPrimeirosNaOrdem", () => {
    // Arrange
    const resposta = seriesEmAlta;

    // Act
    const series = converterSeriesEmAltaDoTmdb(resposta);

    // Assert
    expect(series.map((serie) => [serie.id, serie.titulo, serie.ano])).toEqual([
      ["tmdb-serie-64840", "Signal", 2016],
      ["tmdb-serie-250670", "Maxton Hall - O Mundo Entre Nós", 2024],
      ["tmdb-serie-310818", "A Vingança de Yunchu", 2026],
      ["tmdb-serie-294607", "Trinity", 2026],
      ["tmdb-serie-258862", "Joia Sagrada", 2026],
    ]);
  });
});
