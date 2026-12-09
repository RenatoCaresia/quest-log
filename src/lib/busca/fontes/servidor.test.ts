import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import jogosQuerJogar from "../../../../tests/fixtures/igdb/em-alta-quer-jogar-jogos.json";
import popularidadeQuerJogar from "../../../../tests/fixtures/igdb/em-alta-quer-jogar-popularidade.json";
import jogosDune from "../../../../tests/fixtures/igdb/jogos-dune.json";
import livrosEmAlta from "../../../../tests/fixtures/openlibrary/em-alta-semana.json";
import livrosDuna from "../../../../tests/fixtures/openlibrary/livros-duna.json";
import filmesEmAlta from "../../../../tests/fixtures/tmdb/em-alta-filmes.json";
import seriesEmAlta from "../../../../tests/fixtures/tmdb/em-alta-series.json";
import filmesDuna from "../../../../tests/fixtures/tmdb/filmes-duna.json";
import seriesDuna from "../../../../tests/fixtures/tmdb/series-duna.json";
import type { Fontes } from "../buscar";
import type { FontesDoEmAlta } from "../emAlta";
import { converterJogosDoIgdb, converterJogosEmAltaDoIgdb } from "./igdb";
import { converterLivrosDaOpenLibrary, converterLivrosEmAltaDaOpenLibrary } from "./openlibrary";
import { criarFontes, criarFontesDoEmAlta, registrarFalhas } from "./servidor";
import {
  converterFilmesDoTmdb,
  converterFilmesEmAltaDoTmdb,
  converterSeriesDoTmdb,
  converterSeriesEmAltaDoTmdb,
} from "./tmdb";

// O MSW responde no lugar das quatro APIs: nenhum teste chama a API real.
const servidor = setupServer();

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

// Sem a chave de uma fonte (num preview sem as variáveis, por exemplo), só ela fica
// fora do ar, e o recado no log diz qual variável falta.
describe("criarFontes", () => {
  it.each<[keyof Fontes, string]>([
    ["filmes", "TMDB_READ_ACCESS_TOKEN"],
    ["series", "TMDB_READ_ACCESS_TOKEN"],
    ["jogos", "TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET"],
    ["livros", "OPEN_LIBRARY_CONTACT_EMAIL"],
  ])("criarFontes_SemChaves_%sFalhaDizendoQueFalta %s", async (fonte, variaveis) => {
    // Arrange
    const fontes = criarFontes({});

    // Act
    const busca = fontes[fonte]("duna");

    // Assert
    await expect(busca).rejects.toThrow(`Falta ${variaveis}`);
  });

  it("criarFontes_SoOSegredoDaTwitchFalta_JogosDizemSoEle", async () => {
    // Arrange
    const fontes = criarFontes({ TWITCH_CLIENT_ID: "id-de-teste" });

    // Act
    const busca = fontes.jogos("duna");

    // Assert
    await expect(busca).rejects.toThrow("Falta TWITCH_CLIENT_SECRET.");
  });

  it("criarFontes_ComTodasAsChaves_CadaFonteBuscaNaSuaApi", async () => {
    // Arrange
    servidor.use(
      http.get("https://api.themoviedb.org/3/search/movie", () => HttpResponse.json(filmesDuna)),
      http.get("https://api.themoviedb.org/3/search/tv", () => HttpResponse.json(seriesDuna)),
      http.post("https://id.twitch.tv/oauth2/token", () =>
        HttpResponse.json({ access_token: "token-da-twitch", expires_in: 5_000_000, token_type: "bearer" }),
      ),
      http.post("https://api.igdb.com/v4/games", () => HttpResponse.json(jogosDune)),
      http.get("https://openlibrary.org/search.json", () => HttpResponse.json(livrosDuna)),
    );
    const fontes = criarFontes({
      TMDB_READ_ACCESS_TOKEN: "token-do-tmdb",
      TWITCH_CLIENT_ID: "id-de-teste",
      TWITCH_CLIENT_SECRET: "segredo-de-teste",
      OPEN_LIBRARY_CONTACT_EMAIL: "contato@exemplo.test",
    });

    // Act
    const [filmes, series, jogos, livros] = await Promise.all([
      fontes.filmes("duna"),
      fontes.series("duna"),
      fontes.jogos("dune"),
      fontes.livros("duna"),
    ]);

    // Assert
    expect({ filmes, series, jogos, livros }).toEqual({
      filmes: converterFilmesDoTmdb(filmesDuna, "duna"),
      series: converterSeriesDoTmdb(seriesDuna, "duna"),
      jogos: converterJogosDoIgdb(jogosDune),
      livros: converterLivrosDaOpenLibrary(livrosDuna, "duna"),
    });
  });
});

describe("registrarFalhas", () => {
  it("registrarFalhas_FonteFalha_RegistraOMotivoEContinuaFalhando", async () => {
    // Arrange
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const erro = new Error("api.igdb.com respondeu HTTP 500");
    const fontes = registrarFalhas({ ...criarFontes({}), jogos: vi.fn().mockRejectedValue(erro) });

    // Act
    const busca = fontes.jogos("duna");

    // Assert: o orquestrador ainda precisa ver a falha para avisar "fora do ar"
    await expect(busca).rejects.toThrow("api.igdb.com respondeu HTTP 500");
    expect(log).toHaveBeenCalledWith("[Busca] jogos fora do ar", { mensagem: "api.igdb.com respondeu HTTP 500" });
    log.mockRestore();
  });
});

describe("criarFontesDoEmAlta", () => {
  it.each<[keyof FontesDoEmAlta, string]>([
    ["filmes", "TMDB_READ_ACCESS_TOKEN"],
    ["series", "TMDB_READ_ACCESS_TOKEN"],
    ["jogos", "TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET"],
    ["livros", "OPEN_LIBRARY_CONTACT_EMAIL"],
  ])("criarFontesDoEmAlta_SemChaves_%sFalhaDizendoQueFalta %s", async (fonte, variaveis) => {
    // Arrange
    const fontes = criarFontesDoEmAlta({});

    // Act
    const pedido = fontes[fonte]();

    // Assert
    await expect(pedido).rejects.toThrow(`Falta ${variaveis}`);
  });

  it("criarFontesDoEmAlta_ComTodasAsChaves_CadaFontePedeASuaApi", async () => {
    // Arrange
    servidor.use(
      http.get("https://api.themoviedb.org/3/trending/movie/week", () => HttpResponse.json(filmesEmAlta)),
      http.get("https://api.themoviedb.org/3/trending/tv/week", () => HttpResponse.json(seriesEmAlta)),
      http.post("https://id.twitch.tv/oauth2/token", () =>
        HttpResponse.json({ access_token: "token-da-twitch", expires_in: 5_000_000, token_type: "bearer" }),
      ),
      http.post("https://api.igdb.com/v4/popularity_primitives", () => HttpResponse.json(popularidadeQuerJogar)),
      http.post("https://api.igdb.com/v4/games", () => HttpResponse.json(jogosQuerJogar)),
      http.get("https://openlibrary.org/trending/weekly.json", () => HttpResponse.json(livrosEmAlta)),
    );
    const fontes = criarFontesDoEmAlta({
      TMDB_READ_ACCESS_TOKEN: "token-do-tmdb",
      TWITCH_CLIENT_ID: "id-de-teste",
      TWITCH_CLIENT_SECRET: "segredo-de-teste",
      OPEN_LIBRARY_CONTACT_EMAIL: "contato@exemplo.test",
    });

    // Act
    const [filmes, series, jogos, livros] = await Promise.all([
      fontes.filmes().catch(() => null),
      fontes.series().catch(() => null),
      fontes.jogos().catch(() => null),
      fontes.livros().catch(() => null),
    ]);

    // Assert
    expect({ filmes, series, jogos, livros }).toEqual({
      filmes: converterFilmesEmAltaDoTmdb(filmesEmAlta),
      series: converterSeriesEmAltaDoTmdb(seriesEmAlta),
      jogos: converterJogosEmAltaDoIgdb(popularidadeQuerJogar, jogosQuerJogar),
      livros: converterLivrosEmAltaDaOpenLibrary(livrosEmAlta),
    });
  });

  it("criarFontesDoEmAlta_ComOsEnderecosDoAmbiente_PedeNasFontesFalsas", async () => {
    // Arrange: os endereços que o ponta a ponta usa (playwright.config.ts)
    const FALSAS = "http://localhost:4010";
    servidor.use(
      http.get(`${FALSAS}/tmdb/trending/movie/week`, () => HttpResponse.json(filmesEmAlta)),
      http.get(`${FALSAS}/tmdb/trending/tv/week`, () => HttpResponse.json(seriesEmAlta)),
      http.post(`${FALSAS}/twitch/token`, () =>
        HttpResponse.json({ access_token: "token-das-fontes-falsas", expires_in: 5_000_000, token_type: "bearer" }),
      ),
      http.post(`${FALSAS}/igdb/popularity_primitives`, () => HttpResponse.json(popularidadeQuerJogar)),
      http.post(`${FALSAS}/igdb/games`, () => HttpResponse.json(jogosQuerJogar)),
      http.get(`${FALSAS}/openlibrary/trending/weekly.json`, () => HttpResponse.json(livrosEmAlta)),
    );
    const fontes = criarFontesDoEmAlta({
      TMDB_READ_ACCESS_TOKEN: "token-das-fontes-falsas",
      TWITCH_CLIENT_ID: "id-das-fontes-falsas",
      TWITCH_CLIENT_SECRET: "segredo-das-fontes-falsas",
      OPEN_LIBRARY_CONTACT_EMAIL: "e2e@quest.log",
      TMDB_API_URL: `${FALSAS}/tmdb`,
      IGDB_API_URL: `${FALSAS}/igdb/games`,
      TWITCH_TOKEN_URL: `${FALSAS}/twitch/token`,
      OPEN_LIBRARY_URL: `${FALSAS}/openlibrary`,
    });

    // Act
    const [filmes, series, jogos, livros] = await Promise.all(
      [fontes.filmes(), fontes.series(), fontes.jogos(), fontes.livros()].map((pedido) =>
        pedido.then((resultados) => resultados.length).catch(() => "falhou"),
      ),
    );

    // Assert
    expect({ filmes, series, jogos, livros }).toEqual({ filmes: 5, series: 5, jogos: 5, livros: 5 });
  });
});
