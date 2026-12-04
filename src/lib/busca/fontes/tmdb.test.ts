import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { delay } from "msw";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import filmesDuna from "../../../../tests/fixtures/tmdb/filmes-duna.json";
import filmesVazia from "../../../../tests/fixtures/tmdb/filmes-vazia.json";
import seriesDuna from "../../../../tests/fixtures/tmdb/series-duna.json";
import {
  converterFilmesDoTmdb,
  converterSeriesDoTmdb,
  fonteDeFilmesDoTmdb,
  fonteDeSeriesDoTmdb,
  type FilmeDoTmdb,
} from "./tmdb";

// O MSW responde no lugar do TMDB, com as respostas gravadas: nenhum teste chama a API real.
const API = "https://api.themoviedb.org/3";
const servidor = setupServer();

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

// As respostas reais estão em tests/fixtures/tmdb (gravadas com npm run respostas:gravar).
describe("converterFilmesDoTmdb", () => {
  it("converterFilmesDoTmdb_Duna2021_ViraUmResultadoCompleto", () => {
    // Arrange
    const resposta = filmesDuna;

    // Act
    const [primeiro] = converterFilmesDoTmdb(resposta, "duna");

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

  it("converterFilmesDoTmdb_SemCapaSemDataComUmaAvaliacao_CamposVazios", () => {
    // Arrange: sem capa e sem data, mas com 1 avaliação: aparece, com os campos vazios.
    // (O "Duna" sem capa da resposta real, sem nenhuma avaliação, deixou de aparecer.)
    const resposta = {
      results: [{ id: 7, title: "Duna", release_date: "", poster_path: null, vote_average: 10, vote_count: 1 }],
    };

    // Act
    const [filme] = converterFilmesDoTmdb(resposta, "duna");

    // Assert
    expect(filme).toMatchObject({ titulo: "Duna", ano: null, capa: null, nota: null });
  });

  it("converterFilmesDoTmdb_VinteFilmes_FicaComDez", () => {
    // Arrange: o TMDB manda 20 por página; a busca mostra até 10 por fonte
    const resposta = filmesDuna;

    // Act
    const resultados = converterFilmesDoTmdb(resposta, "duna");

    // Assert
    expect(resultados).toHaveLength(10);
  });
});

// A regra "só aparece o que dá para pôr no backlog" (QL-02, 04/12/2026).
describe("converterFilmesDoTmdb, o que não aparece", () => {
  const filme = (extra: Partial<FilmeDoTmdb>): FilmeDoTmdb => ({
    id: 1,
    title: "Duna",
    original_title: "Dune",
    release_date: "2021-09-15",
    poster_path: "/capa.jpg",
    vote_average: 8,
    vote_count: 100,
    video: false,
    ...extra,
  });

  it("converterFilmesDoTmdb_SemCapaESemAvaliacoes_NaoAparece", () => {
    // Arrange: o cadastro solto, como o trailer que o Renato achou buscando
    const resposta = { results: [filme({ poster_path: null, vote_count: 0 })] };

    // Act
    const resultados = converterFilmesDoTmdb(resposta, "duna");

    // Assert
    expect(resultados).toEqual([]);
  });

  it("converterFilmesDoTmdb_MarcadoComoVideo_NaoAparece", () => {
    // Arrange: show, compilação ou stand-up, com capa e avaliações
    const resposta = { results: [filme({ video: true })] };

    // Act
    const resultados = converterFilmesDoTmdb(resposta, "duna");

    // Assert
    expect(resultados).toEqual([]);
  });

  it("converterFilmesDoTmdb_SemAsPalavrasBuscadas_NaoAparece", () => {
    // Arrange: o TMDB acha "D'una matinada" buscando "duna"
    const resposta = { results: [filme({ title: "D'una matinada", original_title: "D'una matinada" })] };

    // Act
    const resultados = converterFilmesDoTmdb(resposta, "duna");

    // Assert
    expect(resultados).toEqual([]);
  });
});

// As respostas reais para "duna", depois da regra: o que sobra e o que sai.
describe("converterDoTmdb, respostas reais", () => {
  it("converterFilmesDoTmdb_RespostaRealDuna_SaiOCadastroSoltoEFicamDez", () => {
    // Arrange: o oitavo filme ("Duna", sem capa, sem data e sem avaliações) sai
    const resposta = filmesDuna;

    // Act
    const ids = converterFilmesDoTmdb(resposta, "duna").map((filme) => filme.id);

    // Assert
    expect(ids).toEqual([
      "tmdb-filme-438631",
      "tmdb-filme-693134",
      "tmdb-filme-1170608",
      "tmdb-filme-841",
      "tmdb-filme-881460",
      "tmdb-filme-1464568",
      "tmdb-filme-783658",
      "tmdb-filme-191720",
      "tmdb-filme-1274770",
      "tmdb-filme-1283373",
    ]);
  });

  it("converterSeriesDoTmdb_RespostaRealDuna_SaemAsQueNaoTemAVer", () => {
    // Arrange: saem "el poder d'una veu", "Doona!", as séries sobre o Danúbio sem "duna"
    // no nome e as séries sem capa e sem avaliação
    const resposta = seriesDuna;

    // Act
    const titulos = converterSeriesDoTmdb(resposta, "duna").map((serie) => serie.titulo);

    // Assert
    expect(titulos).toEqual([
      "Duna: A Profecia",
      "Duna",
      "Filhos de Duna - O Império Arrakis",
      "Duna World News",
      "A Duna - Árral szemben",
      "Európa kék szalagja a Duna",
      "Dunaj, k vašim službám",
      "Dunali",
      "Vo štvorici po Slovensku od Tatier k Dunaju",
    ]);
  });

  it("converterFilmesDoTmdb_VinteFilmesETresSaem_AindaVemDez", () => {
    // Arrange: 20 filmes; o 2º, o 5º e o 8º são cadastros soltos
    const soltos = new Set([2, 5, 8]);
    const resposta = {
      results: Array.from({ length: 20 }, (_, i) => ({
        id: i + 1,
        title: `Duna ${i + 1}`,
        poster_path: soltos.has(i + 1) ? null : "/capa.jpg",
        vote_count: soltos.has(i + 1) ? 0 : 10,
      })),
    };

    // Act
    const resultados = converterFilmesDoTmdb(resposta, "duna");

    // Assert
    expect(resultados).toHaveLength(10);
    expect(resultados.map((filme) => filme.titulo)).not.toContain("Duna 5");
  });
});

describe("converterSeriesDoTmdb", () => {
  it("converterSeriesDoTmdb_DunaAProfecia_ViraUmResultadoCompleto", () => {
    // Arrange
    const resposta = seriesDuna;

    // Act
    const [primeira] = converterSeriesDoTmdb(resposta, "duna");

    // Assert
    expect(primeira).toEqual({
      id: "tmdb-serie-90228",
      midia: "serie",
      titulo: "Duna: A Profecia",
      tituloOriginal: "Dune: Prophecy",
      ano: 2024,
      autoria: null,
      capa: "https://image.tmdb.org/t/p/w342/9kyqa103Ih22hT955ZaZdipAOAD.jpg",
      nota: 3.6,
    });
  });

  it("converterSeriesDoTmdb_NotaDezComUmaAvaliacao_SemNota", () => {
    // Arrange: "Duna World News", o caso que motivou o mínimo de 5 avaliações
    const resposta = seriesDuna;

    // Act
    const quarta = converterSeriesDoTmdb(resposta, "duna")[3];

    // Assert
    expect(quarta).toMatchObject({ titulo: "Duna World News", nota: null });
  });
});

describe("fonteDeFilmesDoTmdb", () => {
  it("fonteDeFilmesDoTmdb_BuscaDuna_ResultadosConvertidos", async () => {
    // Arrange
    servidor.use(http.get(`${API}/search/movie`, () => HttpResponse.json(filmesDuna)));
    const buscarFilmes = fonteDeFilmesDoTmdb("token-de-teste");

    // Act
    const resultados = await buscarFilmes("duna");

    // Assert
    expect(resultados).toEqual(converterFilmesDoTmdb(filmesDuna, "duna"));
  });

  it("fonteDeFilmesDoTmdb_QualquerBusca_PedeEmPortuguesComOToken", async () => {
    // Arrange: guarda o pedido que chegou ao "TMDB"
    let enderecoPedido = "";
    let autorizacao: string | null = null;
    servidor.use(
      http.get(`${API}/search/movie`, ({ request }) => {
        enderecoPedido = request.url;
        autorizacao = request.headers.get("authorization");
        return HttpResponse.json(filmesVazia);
      }),
    );

    // Act
    await fonteDeFilmesDoTmdb("token-de-teste")("duna: messias");

    // Assert
    const parametros = new URL(enderecoPedido).searchParams;
    expect({
      termo: parametros.get("query"),
      idioma: parametros.get("language"),
      adulto: parametros.get("include_adult"),
      autorizacao,
    }).toEqual({ termo: "duna: messias", idioma: "pt-BR", adulto: "false", autorizacao: "Bearer token-de-teste" });
  });

  it("fonteDeFilmesDoTmdb_PassaDoTempoLimite_Falha", async () => {
    // Arrange: o TMDB nunca responde
    servidor.use(http.get(`${API}/search/movie`, () => delay("infinite").then(() => HttpResponse.json(filmesVazia))));

    // Act: 50 ms no teste, no lugar dos 5 s de verdade
    const busca = fonteDeFilmesDoTmdb("token-de-teste", 50)("duna");

    // Assert
    await expect(busca).rejects.toThrow("api.themoviedb.org demorou mais de 50 ms");
  });

  it("fonteDeFilmesDoTmdb_Resposta500_Falha", async () => {
    // Arrange
    servidor.use(http.get(`${API}/search/movie`, () => HttpResponse.json({}, { status: 500 })));

    // Act
    const busca = fonteDeFilmesDoTmdb("token-de-teste")("duna");

    // Assert: quem chama (o orquestrador) transforma a falha em aviso de fora do ar
    await expect(busca).rejects.toThrow("api.themoviedb.org respondeu HTTP 500");
  });
});

describe("fonteDeSeriesDoTmdb", () => {
  it("fonteDeSeriesDoTmdb_BuscaDuna_ResultadosConvertidos", async () => {
    // Arrange
    servidor.use(http.get(`${API}/search/tv`, () => HttpResponse.json(seriesDuna)));
    const buscarSeries = fonteDeSeriesDoTmdb("token-de-teste");

    // Act
    const resultados = await buscarSeries("duna");

    // Assert
    expect(resultados).toEqual(converterSeriesDoTmdb(seriesDuna, "duna"));
  });
});
