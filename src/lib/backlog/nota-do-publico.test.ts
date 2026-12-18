import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import notaHades from "../../../tests/fixtures/igdb/nota-hades.json";
import notaDune from "../../../tests/fixtures/openlibrary/nota-dune.json";
import notaSemAvaliacoes from "../../../tests/fixtures/openlibrary/nota-sem-avaliacoes.json";
import filmeMatrix from "../../../tests/fixtures/tmdb/filme-matrix.json";
import serieDunaAProfecia from "../../../tests/fixtures/tmdb/serie-duna-a-profecia.json";
import {
  notaDaOpenLibrary,
  notaDoIgdb,
  notaDoPublicoNaFonte,
  notaDoTmdb,
  textoDaNotaDoPublico,
  type AmbienteDaNota,
  type NotaDoPublicoNaFicha,
} from "./nota-do-publico";

// O MSW responde no lugar das fontes, com as respostas gravadas (npm run respostas:gravar -- nota):
// nenhum teste chama a API real, e um pedido sem resposta combinada faz o teste falhar.
const servidor = setupServer();
const TWITCH = "https://id.twitch.tv/oauth2/token";
const IGDB = "https://api.igdb.com/v4/games";
const MATRIX = { id: "tmdb-filme-603", midia: "filme" } as const;
const SERIE = { id: "tmdb-serie-90228", midia: "serie" } as const;
const HADES = { id: "igdb-113112", midia: "jogo" } as const;
const DUNE = { id: "ol-OL893414W", midia: "livro" } as const;

/** Cada teste do IGDB usa uma chave própria: o token da Twitch fica guardado entre as fichas. */
let chaves = 0;
function ambiente(): AmbienteDaNota {
  chaves += 1;
  return {
    TMDB_READ_ACCESS_TOKEN: "token-do-tmdb",
    TWITCH_CLIENT_ID: `id-da-twitch-${chaves}`,
    TWITCH_CLIENT_SECRET: "segredo-da-twitch",
    OPEN_LIBRARY_CONTACT_EMAIL: "teste@quest.log",
  };
}

function twitchEntregaToken(token = "token-da-twitch") {
  return http.post(TWITCH, () => HttpResponse.json({ access_token: token, expires_in: 5_000_000, token_type: "bearer" }));
}

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

describe("notaDoPublicoNaFonte", () => {
  it("notaDoPublicoNaFonte_MatrixNoTmdb_4Virgula1", async () => {
    // Arrange
    let pedido: Request | undefined;
    servidor.use(
      http.get("https://api.themoviedb.org/3/movie/603", ({ request }) => {
        pedido = request;
        return HttpResponse.json(filmeMatrix);
      }),
    );

    // Act
    const nota = await notaDoPublicoNaFonte(MATRIX, ambiente());

    // Assert: 8,266 de 10 no TMDB são 4,1 estrelas.
    expect(nota).toBe(4.1);
    expect(pedido!.headers.get("Authorization")).toBe("Bearer token-do-tmdb");
  });

  it("notaDoPublicoNaFonte_SerieNoTmdb_PedeOsDetalhesDaSerie", async () => {
    // Arrange
    servidor.use(http.get("https://api.themoviedb.org/3/tv/90228", () => HttpResponse.json(serieDunaAProfecia)));

    // Act
    const nota = await notaDoPublicoNaFonte(SERIE, ambiente());

    // Assert: 7,218 de 10.
    expect(nota).toBe(3.6);
  });

  it("notaDoPublicoNaFonte_HadesNoIgdb_PedeSoOJogoComOTokenDaTwitch", async () => {
    // Arrange
    let pedido: { corpo: string; autorizacao: string | null } | undefined;
    servidor.use(
      twitchEntregaToken(),
      http.post(IGDB, async ({ request }) => {
        pedido = { corpo: await request.text(), autorizacao: request.headers.get("Authorization") };
        return HttpResponse.json(notaHades);
      }),
    );

    // Act
    const nota = await notaDoPublicoNaFonte(HADES, ambiente());

    // Assert: 91,48 de 100.
    expect(nota).toBe(4.6);
    expect(pedido).toEqual({
      corpo: "fields total_rating,total_rating_count; where id = 113112;",
      autorizacao: "Bearer token-da-twitch",
    });
  });

  it("notaDoPublicoNaFonte_DuasFichasDeJogo_UmTokenSoDaTwitch", async () => {
    // Arrange
    let tokens = 0;
    servidor.use(
      http.post(TWITCH, () => {
        tokens += 1;
        return HttpResponse.json({ access_token: "token-da-twitch", expires_in: 5_000_000, token_type: "bearer" });
      }),
      http.post(IGDB, () => HttpResponse.json(notaHades)),
    );
    const doServidor = ambiente();

    // Act
    await notaDoPublicoNaFonte(HADES, doServidor);
    await notaDoPublicoNaFonte(HADES, doServidor);

    // Assert
    expect(tokens).toBe(1);
  });

  it("notaDoPublicoNaFonte_IgdbRecusaOToken_AProximaFichaPedeOutro", async () => {
    // Arrange
    let tokens = 0;
    servidor.use(
      http.post(TWITCH, () => {
        tokens += 1;
        return HttpResponse.json({ access_token: `token-${tokens}`, expires_in: 5_000_000, token_type: "bearer" });
      }),
      http.post(IGDB, ({ request }) =>
        request.headers.get("Authorization") === "Bearer token-1" ? new HttpResponse(null, { status: 401 }) : HttpResponse.json(notaHades),
      ),
    );
    const doServidor = ambiente();

    // Act
    const primeira = notaDoPublicoNaFonte(HADES, doServidor);
    await expect(primeira).rejects.toThrow("api.igdb.com respondeu HTTP 401");
    const segunda = await notaDoPublicoNaFonte(HADES, doServidor);

    // Assert
    expect(segunda).toBe(4.6);
    expect(tokens).toBe(2);
  });

  it("notaDoPublicoNaFonte_IdDoJogoQueNaoEhNumero_FalhaSemPedirAoIgdb", async () => {
    // Arrange: sem resposta combinada, um pedido ao IGDB faria o teste falhar de outro jeito.
    const jogo = { id: "igdb-1; fields *", midia: "jogo" } as const;

    // Act
    const nota = notaDoPublicoNaFonte(jogo, ambiente());

    // Assert
    await expect(nota).rejects.toThrow("O id do jogo não é um número do IGDB.");
  });

  it("notaDoPublicoNaFonte_VolumeGoogle_SemNotaESemConsultarOutraFonte", async () => {
    // Arrange
    let pedidos = 0;
    servidor.use(http.get("https://openlibrary.org/search.json", () => {
      pedidos++;
      return HttpResponse.json(notaDune);
    }));

    // Act
    const nota = await notaDoPublicoNaFonte({ id: "gb-livro_1-a", midia: "livro" }, ambiente());

    // Assert
    expect({ nota, pedidos }).toEqual({ nota: null, pedidos: 0 });
  });

  it("notaDoPublicoNaFonte_DuneNaOpenLibrary_PedeSoANotaDaObra", async () => {
    // Arrange
    let endereco: URL | undefined;
    servidor.use(
      http.get("https://openlibrary.org/search.json", ({ request }) => {
        endereco = new URL(request.url);
        return HttpResponse.json(notaDune);
      }),
    );

    // Act
    const nota = await notaDoPublicoNaFonte(DUNE, ambiente());

    // Assert: 4,32 de 5.
    expect(nota).toBe(4.3);
    expect(endereco!.searchParams.get("q")).toBe("key:/works/OL893414W");
    expect(endereco!.searchParams.get("fields")).toBe("key,ratings_average,ratings_count");
  });

  it("notaDoPublicoNaFonte_LivroSemAvaliacoes_SemNota", async () => {
    // Arrange
    servidor.use(http.get("https://openlibrary.org/search.json", () => HttpResponse.json(notaSemAvaliacoes)));

    // Act
    const nota = await notaDoPublicoNaFonte({ id: "ol-OL28769034W", midia: "livro" }, ambiente());

    // Assert
    expect(nota).toBeNull();
  });

  it("notaDoPublicoNaFonte_TmdbComErro500_Falha", async () => {
    // Arrange
    servidor.use(http.get("https://api.themoviedb.org/3/movie/603", () => new HttpResponse(null, { status: 500 })));

    // Act
    const nota = notaDoPublicoNaFonte(MATRIX, ambiente());

    // Assert
    await expect(nota).rejects.toThrow("api.themoviedb.org respondeu HTTP 500");
  });

  it("notaDoPublicoNaFonte_TmdbPassaDoTempoLimite_Falha", async () => {
    // Arrange
    servidor.use(
      http.get("https://api.themoviedb.org/3/movie/603", async () => {
        await delay(200);
        return HttpResponse.json(filmeMatrix);
      }),
    );

    // Act
    const nota = notaDoPublicoNaFonte(MATRIX, ambiente(), 50);

    // Assert
    await expect(nota).rejects.toThrow("api.themoviedb.org demorou mais de 50 ms");
  });

  it.each([
    [MATRIX, { TMDB_READ_ACCESS_TOKEN: undefined }, "Falta TMDB_READ_ACCESS_TOKEN"],
    [HADES, { TWITCH_CLIENT_SECRET: undefined }, "Falta TWITCH_CLIENT_ID ou TWITCH_CLIENT_SECRET"],
    [DUNE, { OPEN_LIBRARY_CONTACT_EMAIL: undefined }, "Falta OPEN_LIBRARY_CONTACT_EMAIL"],
  ] as const)("notaDoPublicoNaFonte_SemAChave_%#_FalhaDizendoQualFalta", async (item, semChave, recado) => {
    // Arrange
    const semAChave = { ...ambiente(), ...semChave };

    // Act
    const nota = notaDoPublicoNaFonte(item, semAChave);

    // Assert
    await expect(nota).rejects.toThrow(recado);
  });

  it("notaDoPublicoNaFonte_EnderecosDasFontesFalsas_PedeNelas", async () => {
    // Arrange: o ponta a ponta aponta as fontes para um servidor falso.
    const pedidos: string[] = [];
    const guardar = ({ request }: { request: Request }) => {
      pedidos.push(new URL(request.url).pathname);
    };
    servidor.use(
      http.get("http://localhost:4010/tmdb/movie/603", (contexto) => (guardar(contexto), HttpResponse.json(filmeMatrix))),
      http.post("http://localhost:4010/twitch/token", (contexto) => (guardar(contexto), HttpResponse.json({ access_token: "falso", expires_in: 5_000_000 }))),
      http.post("http://localhost:4010/igdb/games", (contexto) => (guardar(contexto), HttpResponse.json(notaHades))),
      http.get("http://localhost:4010/openlibrary/search.json", (contexto) => (guardar(contexto), HttpResponse.json(notaDune))),
    );
    const falso: AmbienteDaNota = {
      ...ambiente(),
      TMDB_API_URL: "http://localhost:4010/tmdb",
      TWITCH_TOKEN_URL: "http://localhost:4010/twitch/token",
      IGDB_API_URL: "http://localhost:4010/igdb/games",
      OPEN_LIBRARY_URL: "http://localhost:4010/openlibrary",
    };

    // Act
    for (const item of [MATRIX, HADES, DUNE]) await notaDoPublicoNaFonte(item, falso);

    // Assert
    expect(pedidos).toEqual(["/tmdb/movie/603", "/twitch/token", "/igdb/games", "/openlibrary/search.json"]);
  });
});

describe("as notas de cada fonte", () => {
  it.each([
    [4, null],
    [5, 4.1],
    [6, 4.1],
  ])("notaDoTmdb_%i_Avaliacoes_%s", (avaliacoes, esperada) => {
    // Arrange
    const resposta = { vote_average: 8.266, vote_count: avaliacoes };

    // Act
    const nota = notaDoTmdb(resposta);

    // Assert
    expect(nota).toBe(esperada);
  });

  it("notaDoIgdb_JogoQueNaoVeio_SemNota", () => {
    // Arrange, Act
    const nota = notaDoIgdb([]);

    // Assert
    expect(nota).toBeNull();
  });

  it("notaDaOpenLibrary_ObraQueNaoVeio_SemNota", () => {
    // Arrange, Act
    const nota = notaDaOpenLibrary({ docs: [] });

    // Assert
    expect(nota).toBeNull();
  });
});

describe("textoDaNotaDoPublico", () => {
  it.each<[NotaDoPublicoNaFicha, string]>([
    [4.1, "4,1"],
    [4, "4,0"],
    [null, "sem nota"],
    ["indisponivel", "indisponível agora"],
  ])("textoDaNotaDoPublico_%s_%s", (nota, texto) => {
    // Arrange, Act
    const escrito = textoDaNotaDoPublico(nota);

    // Assert
    expect(escrito).toBe(texto);
  });
});
