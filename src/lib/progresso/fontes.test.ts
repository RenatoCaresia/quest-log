import { describe, expect, it } from "vitest";
import paginasDune from "../../../tests/fixtures/openlibrary/paginas-dune.json";
import paginasSemNumero from "../../../tests/fixtures/openlibrary/paginas-sem-numero.json";
import serieBreakingBad from "../../../tests/fixtures/tmdb/serie-breaking-bad.json";
import serieDunaAProfecia from "../../../tests/fixtures/tmdb/serie-duna-a-profecia.json";
import { episodiosDoTmdb, paginasDaOpenLibrary } from "./fontes";

// As respostas reais estão em tests/fixtures (gravadas com npm run respostas:gravar -- progresso).
// Critérios em docs/features/ql-10-progresso.feature: os especiais (a temporada 0) ficam de fora.
describe("episodiosDoTmdb", () => {
  it("episodiosDoTmdb_DunaAProfecia_DuasTemporadasSemOsEspeciais", () => {
    // Act
    const episodios = episodiosDoTmdb(serieDunaAProfecia);

    // Assert
    expect(episodios).toEqual([6, 8]);
  });

  it("episodiosDoTmdb_BreakingBad_CincoTemporadasSemOsEspeciais", () => {
    // Act
    const episodios = episodiosDoTmdb(serieBreakingBad);

    // Assert
    expect(episodios).toEqual([7, 13, 13, 13, 16]);
  });

  it("episodiosDoTmdb_TemporadaAnunciadaSemEpisodios_FicaDeFora", () => {
    // Arrange: uma terceira temporada anunciada, ainda sem episódios
    const resposta = {
      seasons: [...serieDunaAProfecia.seasons, { ...serieDunaAProfecia.seasons[2], season_number: 3, episode_count: 0 }],
    };

    // Act
    const episodios = episodiosDoTmdb(resposta);

    // Assert
    expect(episodios).toEqual([6, 8]);
  });

  it("episodiosDoTmdb_TemporadasForaDeOrdem_FicamEmOrdem", () => {
    // Arrange
    const [especiais, primeira, segunda] = serieDunaAProfecia.seasons;
    const resposta = { seasons: [segunda, especiais, primeira] };

    // Act
    const episodios = episodiosDoTmdb(resposta);

    // Assert
    expect(episodios).toEqual([6, 8]);
  });

  it.each<[string, { seasons?: { season_number: number; episode_count: number }[] }]>([
    ["SemOCampoDasTemporadas", {}],
    ["SoComOsEspeciais", { seasons: [{ season_number: 0, episode_count: 17 }] }],
    ["ForaDaTravaDaSerie", { seasons: [{ season_number: 1, episode_count: 10_001 }] }],
  ])("episodiosDoTmdb_%s_SemEpisodios", (_cenario, resposta) => {
    // Act
    const episodios = episodiosDoTmdb(resposta);

    // Assert
    expect(episodios).toBeNull();
  });
});

// Critérios em docs/features/ql-10-progresso.feature ("o total de páginas vem da Open Library").
describe("paginasDaOpenLibrary", () => {
  it("paginasDaOpenLibrary_Dune_605", () => {
    // Act
    const paginas = paginasDaOpenLibrary(paginasDune);

    // Assert
    expect(paginas).toBe(605);
  });

  it.each<[string, { docs: { number_of_pages_median?: number | null }[] }]>([
    ["SemONumeroNaFonte", paginasSemNumero],
    ["SemNenhumLivro", { docs: [] }],
    ["NumeroNulo", { docs: [{ number_of_pages_median: null }] }],
    ["AcimaDe10000", { docs: [{ number_of_pages_median: 10_001 }] }],
    ["Zero", { docs: [{ number_of_pages_median: 0 }] }],
  ])("paginasDaOpenLibrary_%s_SemTotal", (_cenario, resposta) => {
    // Act
    const paginas = paginasDaOpenLibrary(resposta);

    // Assert
    expect(paginas).toBeNull();
  });
});
