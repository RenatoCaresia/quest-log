import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import filmesEmAlta from "../../../../tests/fixtures/tmdb/em-alta-filmes.json";
import seriesEmAlta from "../../../../tests/fixtures/tmdb/em-alta-series.json";
import jogosQuerJogar from "../../../../tests/fixtures/igdb/em-alta-quer-jogar-jogos.json";
import popularidadeQuerJogar from "../../../../tests/fixtures/igdb/em-alta-quer-jogar-popularidade.json";
import jogosVisitas from "../../../../tests/fixtures/igdb/em-alta-visitas-jogos.json";
import popularidadeVisitas from "../../../../tests/fixtures/igdb/em-alta-visitas-popularidade.json";
import livrosEmAlta from "../../../../tests/fixtures/openlibrary/em-alta-semana.json";
import { converterJogosEmAltaDoIgdb, emAltaDeJogosDoIgdb } from "./igdb";
import { converterLivrosEmAltaDaOpenLibrary, emAltaDeLivrosDaOpenLibrary } from "./openlibrary";
import {
  converterFilmesEmAltaDoTmdb,
  converterSeriesEmAltaDoTmdb,
  emAltaDeFilmesDoTmdb,
  emAltaDeSeriesDoTmdb,
} from "./tmdb";

// O que está em alta na busca vazia (QL-11, docs/features/ql-11-em-alta.feature), com as
// respostas reais gravadas em tests/fixtures (npm run respostas:gravar -- em-alta).
// O MSW responde no lugar das fontes: nenhum teste chama uma API real.
const TMDB = "https://api.themoviedb.org/3";
const IGDB = "https://api.igdb.com/v4";
const CHAVES_DA_TWITCH = { clientId: "id-de-teste", clientSecret: "segredo-de-teste" };

/** A Twitch de mentira: entrega um token para a IGDB. */
const twitchEntregaToken = http.post("https://id.twitch.tv/oauth2/token", () =>
  HttpResponse.json({ access_token: "token-da-twitch", expires_in: 5_000_000, token_type: "bearer" }),
);
const servidor = setupServer();

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());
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

describe("converterJogosEmAltaDoIgdb", () => {
  it("converterJogosEmAltaDoIgdb_RespostaRealDoQuerJogar_OsCincoMaisPopularesNaOrdem", () => {
    // Arrange: a popularidade dá a ordem; os detalhes chegam numa ordem qualquer
    const populares = popularidadeQuerJogar;
    const jogos = jogosQuerJogar;

    // Act
    const emAlta = converterJogosEmAltaDoIgdb(populares, jogos);

    // Assert
    expect(emAlta.map((jogo) => [jogo.titulo, jogo.autoria, jogo.ano])).toEqual([
      ["Grand Theft Auto VI", "Rockstar Games", 2026],
      ["Cyberpunk 2077", "CD Projekt RED", 2020],
      ["Red Dead Redemption 2", "Rockstar Games", 2018],
      ["Arena Breakout: Infinite", "Morefun Studio Group", 2025],
      ["Elden Ring", "FromSoftware", 2022],
    ]);
  });

  it("converterJogosEmAltaDoIgdb_VisitasComJogosEroticos_NenhumAparece", () => {
    // Arrange: da 6ª à 11ª posição das visitas, dois jogos eróticos (tema 42) e uma DLC
    const populares = popularidadeVisitas.slice(5, 11);
    const jogos = jogosVisitas;

    // Act
    const emAlta = converterJogosEmAltaDoIgdb(populares, jogos);

    // Assert
    expect(emAlta.map((jogo) => jogo.titulo)).toEqual([
      "Clair Obscur: Expedition 33",
      "Sedap! A Culinary Adventure",
      "CAPTCHA Hell",
    ]);
  });
});

describe("converterLivrosEmAltaDaOpenLibrary", () => {
  it("converterLivrosEmAltaDaOpenLibrary_RespostaRealDaSemana_OsCincoPrimeirosNaOrdem", () => {
    // Arrange
    const resposta = livrosEmAlta;

    // Act
    const livros = converterLivrosEmAltaDaOpenLibrary(resposta);

    // Assert
    expect(livros.map((livro) => [livro.id, livro.titulo, livro.autoria, livro.ano])).toEqual([
      ["ol-OL17930368W", "Atomic Habits", "James Clear", 2016],
      ["ol-OL2010879W", "Rich Dad, Poor Dad", "Robert T. Kiyosaki", 1997],
      ["ol-OL1968368W", "The 48 Laws of Power", "Robert Greene", 1998],
      ["ol-OL5735363W", "The Hunger Games", "Suzanne Collins", 2008],
      ["ol-OL1063267W", "How to Win Friends and Influence People", "Dale Carnegie", 1936],
    ]);
    expect(livros[0].capa).toBe("https://covers.openlibrary.org/b/id/12539702-M.jpg");
  });
});

describe("emAltaDeFilmesDoTmdb", () => {
  it("emAltaDeFilmesDoTmdb_TendenciasDaSemana_PedeEmPortuguesEConverte", async () => {
    // Arrange: guarda o pedido que chegou ao "TMDB"
    let enderecoPedido = "";
    let autorizacao: string | null = null;
    servidor.use(
      http.get(`${TMDB}/trending/movie/week`, ({ request }) => {
        enderecoPedido = request.url;
        autorizacao = request.headers.get("authorization");
        return HttpResponse.json(filmesEmAlta);
      }),
    );

    // Act
    const filmes = await emAltaDeFilmesDoTmdb("token-de-teste")();

    // Assert
    expect(filmes).toEqual(converterFilmesEmAltaDoTmdb(filmesEmAlta));
    expect({ idioma: new URL(enderecoPedido).searchParams.get("language"), autorizacao }).toEqual({
      idioma: "pt-BR",
      autorizacao: "Bearer token-de-teste",
    });
  });
});

describe("emAltaDeSeriesDoTmdb", () => {
  it("emAltaDeSeriesDoTmdb_TendenciasDaSemana_Converte", async () => {
    // Arrange
    servidor.use(http.get(`${TMDB}/trending/tv/week`, () => HttpResponse.json(seriesEmAlta)));

    // Act
    const series = await emAltaDeSeriesDoTmdb("token-de-teste")();

    // Assert
    expect(series).toEqual(converterSeriesEmAltaDoTmdb(seriesEmAlta));
  });
});

describe("emAltaDeJogosDoIgdb", () => {
  it("emAltaDeJogosDoIgdb_QuerJogar_PedeAPopularidadeEDepoisOsJogos", async () => {
    // Arrange: guarda o pedido de popularidade e o de jogos
    const pedidos: Record<string, string> = {};
    servidor.use(
      twitchEntregaToken,
      http.post(`${IGDB}/popularity_primitives`, async ({ request }) => {
        pedidos.popularidade = await request.text();
        return HttpResponse.json(popularidadeQuerJogar);
      }),
      http.post(`${IGDB}/games`, async ({ request }) => {
        pedidos.jogos = await request.text();
        return HttpResponse.json(jogosQuerJogar);
      }),
    );

    // Act
    const jogos = await emAltaDeJogosDoIgdb(CHAVES_DA_TWITCH)();

    // Assert: o tipo 2 é o "quero jogar"; os detalhes vêm só dos jogos da lista
    expect(jogos).toEqual(converterJogosEmAltaDoIgdb(popularidadeQuerJogar, jogosQuerJogar));
    expect(pedidos.popularidade).toContain("where popularity_type = 2; sort value desc;");
    expect(pedidos.jogos).toContain(`where id = (${popularidadeQuerJogar.map((jogo) => jogo.game_id).join(",")});`);
  });

  it("emAltaDeJogosDoIgdb_PopularidadeVazia_NaoPedeOsJogos", async () => {
    // Arrange: nenhum jogo popular; o pedido de jogos não deveria sair
    let pediuOsJogos = false;
    servidor.use(
      twitchEntregaToken,
      http.post(`${IGDB}/popularity_primitives`, () => HttpResponse.json([])),
      http.post(`${IGDB}/games`, () => {
        pediuOsJogos = true;
        return HttpResponse.json([]);
      }),
    );

    // Act
    const jogos = await emAltaDeJogosDoIgdb(CHAVES_DA_TWITCH)();

    // Assert
    expect({ jogos, pediuOsJogos }).toEqual({ jogos: [], pediuOsJogos: false });
  });
});

describe("emAltaDeLivrosDaOpenLibrary", () => {
  it("emAltaDeLivrosDaOpenLibrary_TendenciasDaSemana_PedeComOContatoEConverte", async () => {
    // Arrange: a Open Library pede um User-Agent com um contato
    let agente: string | null = null;
    servidor.use(
      http.get("https://openlibrary.org/trending/weekly.json", ({ request }) => {
        agente = request.headers.get("user-agent");
        return HttpResponse.json(livrosEmAlta);
      }),
    );

    // Act
    const livros = await emAltaDeLivrosDaOpenLibrary("contato@exemplo.com")();

    // Assert
    expect(livros).toEqual(converterLivrosEmAltaDaOpenLibrary(livrosEmAlta));
    expect(agente).toBe("QuestLog/0.1 (contato@exemplo.com)");
  });
});

describe("Em alta, as fontes que falham", () => {
  it("emAltaDeFilmesDoTmdb_PassaDoTempoLimite_Falha", async () => {
    // Arrange: o TMDB nunca responde
    servidor.use(http.get(`${TMDB}/trending/movie/week`, () => delay("infinite").then(() => HttpResponse.json({}))));

    // Act: 50 ms no teste, no lugar dos 5 s de verdade
    const pedido = emAltaDeFilmesDoTmdb("token-de-teste", 50)();

    // Assert: quem chama transforma a falha no aviso da fileira
    await expect(pedido).rejects.toThrow("api.themoviedb.org demorou mais de 50 ms");
  });

  it("emAltaDeJogosDoIgdb_Popularidade500_Falha", async () => {
    // Arrange
    servidor.use(
      twitchEntregaToken,
      http.post(`${IGDB}/popularity_primitives`, () => HttpResponse.json({}, { status: 500 })),
    );

    // Act
    const pedido = emAltaDeJogosDoIgdb(CHAVES_DA_TWITCH)();

    // Assert
    await expect(pedido).rejects.toThrow("api.igdb.com respondeu HTTP 500");
  });

  it("emAltaDeJogosDoIgdb_TokenRecusado_PedeOutroNaVezSeguinte", async () => {
    // Arrange: a IGDB recusa o primeiro token, como quando a Twitch o revoga antes de vencer
    let tokensPedidos = 0;
    let recusou = false;
    servidor.use(
      http.post("https://id.twitch.tv/oauth2/token", () => {
        tokensPedidos += 1;
        return HttpResponse.json({ access_token: `token-${tokensPedidos}`, expires_in: 5_000_000, token_type: "bearer" });
      }),
      http.post(`${IGDB}/popularity_primitives`, () => {
        if (recusou) return HttpResponse.json([]);
        recusou = true;
        return HttpResponse.json({}, { status: 401 });
      }),
    );
    const verJogos = emAltaDeJogosDoIgdb(CHAVES_DA_TWITCH);
    await verJogos().catch(() => null);

    // Act
    const jogos = await verJogos();

    // Assert
    expect({ jogos, tokensPedidos }).toEqual({ jogos: [], tokensPedidos: 2 });
  });

  it("emAltaDeLivrosDaOpenLibrary_Resposta500_Falha", async () => {
    // Arrange
    servidor.use(http.get("https://openlibrary.org/trending/weekly.json", () => HttpResponse.json({}, { status: 500 })));

    // Act
    const pedido = emAltaDeLivrosDaOpenLibrary("contato@exemplo.com")();

    // Assert
    await expect(pedido).rejects.toThrow("openlibrary.org respondeu HTTP 500");
  });
});
