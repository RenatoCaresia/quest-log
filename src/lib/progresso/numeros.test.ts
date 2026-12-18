import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import paginasDune from "../../../tests/fixtures/openlibrary/paginas-dune.json";
import paginasSemNumero from "../../../tests/fixtures/openlibrary/paginas-sem-numero.json";
import serieDunaAProfecia from "../../../tests/fixtures/tmdb/serie-duna-a-profecia.json";
import { numerosDaFonte, type AmbienteDosNumeros } from "./numeros";

// O MSW responde no lugar do TMDB e da Open Library, com as respostas gravadas: nenhum teste
// chama a API real, e um pedido sem resposta combinada faz o teste falhar.
const servidor = setupServer();
const TOKEN = "token-de-teste";
const AMBIENTE: AmbienteDosNumeros = { TMDB_READ_ACCESS_TOKEN: TOKEN, OPEN_LIBRARY_CONTACT_EMAIL: "teste@quest.log" };
const SERIE = { id: "tmdb-serie-90228", midia: "serie" } as const;
const LIVRO = { id: "ol-OL893414W", midia: "livro" } as const;

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => {}));
afterEach(() => {
  servidor.resetHandlers();
  vi.restoreAllMocks();
});
afterAll(() => servidor.close());

describe("numerosDaFonte", () => {
  it("numerosDaFonte_VolumeGoogle_SemTotalAutomatico", async () => {
    // Arrange
    let pedidos = 0;
    servidor.use(http.get("https://openlibrary.org/search.json", () => {
      pedidos++;
      return HttpResponse.json(paginasDune);
    }));

    // Act
    const numeros = await numerosDaFonte({ id: "gb-livro_1-a", midia: "livro" }, AMBIENTE);

    // Assert
    expect({ numeros, pedidos }).toEqual({ numeros: null, pedidos: 0 });
  });

  it("numerosDaFonte_SerieDunaAProfecia_OsEpisodiosSemOsEspeciais", async () => {
    // Arrange
    let pedido: Request | undefined;
    servidor.use(
      http.get("https://api.themoviedb.org/3/tv/90228", ({ request }) => {
        pedido = request;
        return HttpResponse.json(serieDunaAProfecia);
      }),
    );

    // Act
    const numeros = await numerosDaFonte(SERIE, AMBIENTE);

    // Assert
    expect(numeros).toEqual({ episodios_por_temporada: [6, 8] });
    expect(new URL(pedido!.url).searchParams.get("language")).toBe("pt-BR");
    expect(pedido!.headers.get("Authorization")).toBe(`Bearer ${TOKEN}`);
  });

  it("numerosDaFonte_LivroDune_605Paginas", async () => {
    // Arrange
    let pedido: Request | undefined;
    servidor.use(
      http.get("https://openlibrary.org/search.json", ({ request }) => {
        pedido = request;
        return HttpResponse.json(paginasDune);
      }),
    );

    // Act
    const numeros = await numerosDaFonte(LIVRO, AMBIENTE);

    // Assert
    expect(numeros).toEqual({ total_de_paginas: 605 });
    expect(new URL(pedido!.url).searchParams.get("q")).toBe("key:/works/OL893414W");
    expect(pedido!.headers.get("User-Agent")).toBe("QuestLog/0.1 (teste@quest.log)");
  });

  it("numerosDaFonte_LivroSemONumeroNaFonte_SemNumeros", async () => {
    // Arrange
    servidor.use(http.get("https://openlibrary.org/search.json", () => HttpResponse.json(paginasSemNumero)));

    // Act
    const numeros = await numerosDaFonte({ id: "ol-OL28769034W", midia: "livro" }, AMBIENTE);

    // Assert
    expect(numeros).toBeNull();
  });

  it.each([["filme", "tmdb-filme-438631"], ["jogo", "igdb-113112"]] as const)(
    "numerosDaFonte_%s_SemProgressoESemPedido",
    async (midia, id) => {
      // Act: sem resposta combinada, um pedido faria o teste falhar
      const numeros = await numerosDaFonte({ id, midia }, AMBIENTE);

      // Assert
      expect(numeros).toBeNull();
    },
  );

  it.each([
    ["Erro500", () => new HttpResponse(null, { status: 500 })],
    ["SerieQueNaoExiste404", () => new HttpResponse(null, { status: 404 })],
  ])("numerosDaFonte_TmdbCom%s_SemNumeros", async (_cenario, resposta) => {
    // Arrange
    servidor.use(http.get("https://api.themoviedb.org/3/tv/90228", resposta));

    // Act
    const numeros = await numerosDaFonte(SERIE, AMBIENTE);

    // Assert
    expect(numeros).toBeNull();
    expect(console.error).toHaveBeenCalledWith("[Progresso] não deu para buscar os números", {
      mensagem: expect.stringContaining("api.themoviedb.org"),
    });
  });

  // Ao adicionar já começado (QL-03), o id vem da tela por uma ação pública, e vai no endereço da fonte.
  it.each([
    ["serie", "tmdb-serie-1/../../account"],
    ["serie", "tmdb-filme-438631"],
    ["serie", "xtmdb-serie-90228"],
    ["livro", "ol-OL893414W OR key:*"],
    ["livro", "ol-OLW"],
  ] as const)("numerosDaFonte_%sComOId%s_NemPedeAFonte", async (midia, id) => {
    // Arrange
    let pedidos = 0;
    servidor.use(
      http.get("https://api.themoviedb.org/*", () => (pedidos++, HttpResponse.json(serieDunaAProfecia))),
      http.get("https://openlibrary.org/*", () => (pedidos++, HttpResponse.json(paginasDune))),
    );

    // Act
    const numeros = await numerosDaFonte({ id, midia }, AMBIENTE);

    // Assert
    expect({ numeros, pedidos }).toEqual({ numeros: null, pedidos: 0 });
  });

  it("numerosDaFonte_TempoEsgotado_SemNumeros", async () => {
    // Arrange
    servidor.use(
      http.get("https://openlibrary.org/search.json", async () => {
        await delay(200);
        return HttpResponse.json(paginasDune);
      }),
    );

    // Act
    const numeros = await numerosDaFonte(LIVRO, AMBIENTE, 20);

    // Assert
    expect(numeros).toBeNull();
    expect(console.error).toHaveBeenCalledWith("[Progresso] não deu para buscar os números", {
      mensagem: "openlibrary.org demorou mais de 20 ms",
    });
  });

  it.each<[string, { id: string; midia: "serie" | "livro" }, AmbienteDosNumeros, string]>([
    ["SerieSemOToken", SERIE, { OPEN_LIBRARY_CONTACT_EMAIL: "teste@quest.log" }, "TMDB_READ_ACCESS_TOKEN"],
    ["LivroSemOEmail", LIVRO, { TMDB_READ_ACCESS_TOKEN: TOKEN }, "OPEN_LIBRARY_CONTACT_EMAIL"],
  ])("numerosDaFonte_%s_SemNumerosESemPedido", async (_cenario, item, ambiente, variavel) => {
    // Act
    const numeros = await numerosDaFonte(item, ambiente);

    // Assert
    expect(numeros).toBeNull();
    expect(console.error).toHaveBeenCalledWith("[Progresso] não deu para buscar os números", {
      mensagem: expect.stringContaining(variavel),
    });
  });

  it("numerosDaFonte_ComOutroEndereco_PedeAoEnderecoDoAmbiente", async () => {
    // Arrange: o endereço que o ponta a ponta usa, com as respostas gravadas
    servidor.use(http.get("http://localhost:4010/tmdb/tv/90228", () => HttpResponse.json(serieDunaAProfecia)));

    // Act
    const numeros = await numerosDaFonte(SERIE, { ...AMBIENTE, TMDB_API_URL: "http://localhost:4010/tmdb" });

    // Assert
    expect(numeros).toEqual({ episodios_por_temporada: [6, 8] });
  });

  it("numerosDaFonte_FonteComErro_OLogNaoTemOToken", async () => {
    // Arrange
    servidor.use(http.get("https://api.themoviedb.org/3/tv/90228", () => new HttpResponse(null, { status: 401 })));

    // Act
    await numerosDaFonte(SERIE, AMBIENTE);

    // Assert
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain(TOKEN);
  });
});
