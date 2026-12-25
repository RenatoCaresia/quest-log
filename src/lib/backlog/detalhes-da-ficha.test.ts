import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { consultarDetalhes, dadosDaTela, dadosDoJogo, dadosDoLivro } from "./detalhes-da-ficha";

const servidor = setupServer();
const tmdb = "https://api.themoviedb.org/3/movie/603";
const ambiente = { TMDB_READ_ACCESS_TOKEN: "teste" };
beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

describe("detalhes públicos da ficha", () => {
  it("consultarDetalhes_Filme_TrazDirecaoDuracaoNotaETrailerJuntos", async () => {
    // Arrange
    servidor.use(http.get(tmdb, ({ request }) => {
      const parametros = new URL(request.url).searchParams;
      if (parametros.get("language") !== "pt-BR" || parametros.get("append_to_response") !== "credits,videos") return new HttpResponse(null, { status: 400 });
      return HttpResponse.json({
        runtime: 125, genres: [{ name: "Drama" }], vote_count: 99, vote_average: 8,
        credits: { crew: [{ name: "Direção", job: "Director" }] },
        videos: { results: [{ site: "YouTube", key: "0123456789A", type: "Trailer" }] },
      });
    }));
    // Act
    const resposta = await consultarDetalhes("tmdb-filme-603", "filme", ambiente);
    // Assert
    expect(resposta).toMatchObject({ nota: 4, dados: { autoria: "Direção", complemento: "2h05min", generos: "Drama", trailer: "https://www.youtube.com/watch?v=0123456789A" } });
  });

  it("dadosDaTela_ParaOBalconista_DistingueFilmeDeEpisodio", () => {
    // Arrange
    const dados = { runtime: 130, episode_run_time: [42] };
    // Act / Assert
    expect(dadosDaTela(dados, false)).toHaveProperty("minutos", 130);
    expect(dadosDaTela(dados, true)).toHaveProperty("minutos", 42);
    expect(dadosDaTela({}, true).minutos).toBeUndefined();
  });

  // O TMDB não traduz estes gêneros nem com language=pt-BR (visto na revisão de 24/12/2026).
  it.each([
    ["Action & Adventure", "Ação e aventura"],
    ["Sci-Fi & Fantasy", "Ficção científica e fantasia"],
    ["War & Politics", "Guerra e política"],
    ["Kids", "Infantil"],
    ["News", "Notícias"],
    ["Soap", "Novela"],
    ["Drama", "Drama"],
  ])("dadosDaTela_Genero%s_EmPortugues", (name, esperado) => {
    // Act
    const { generos } = dadosDaTela({ genres: [{ name }] }, true);
    // Assert
    expect(generos).toBe(esperado);
  });

  it("dadosDaTela_SerieSemTrailerValido_ExibeTemporadasSemLink", () => {
    // Arrange / Act
    const serie = dadosDaTela({ number_of_seasons: 2, status: "Ended", videos: { results: [{ site: "YouTube", type: "Trailer", key: "../" }] } }, true);
    // Assert
    expect(serie.trailer).toBeUndefined();
    expect(serie.complemento).toBe("2 temporadas · Encerrada");
    expect(dadosDaTela({}, false).creditos).toEqual([]);
  });

  it("dadosDoJogo_ListaVazia_NaoInventaInformacao", () => {
    // Arrange / Act
    const jogo = dadosDoJogo({ platforms: [], videos: [], genres: [] });
    // Assert
    expect(jogo.creditos).toEqual([]);
    expect(jogo.generos).toBeUndefined();
    expect(jogo.trailer).toBeUndefined();
  });

  it("dadosDoLivro_DuasFontes_ExtraiTextoECreditos", () => {
    // Arrange / Act
    const ol = dadosDoLivro({ description: { value: "Texto" } });
    const gb = dadosDoLivro({ description: "<p>Resumo</p>", industryIdentifiers: [{ type: "ISBN_13", identifier: "123" }] });
    // Assert
    expect(ol.resumo).toBe("Texto");
    expect(gb.resumo).toBe("Resumo");
    expect(gb.creditos).toEqual([["ISBN", "123"]]);
  });

  it("consultarDetalhes_FonteIndisponivel_RejeitaSemInventarDados", async () => {
    // Arrange
    servidor.use(http.get(tmdb, () => new HttpResponse(null, { status: 500 })));
    // Act / Assert
    await expect(consultarDetalhes("tmdb-filme-603", "filme", ambiente)).rejects.toThrow("HTTP 500");
    servidor.use(http.get(tmdb, async () => { await delay(120); return HttpResponse.json({}); }));
    await expect(consultarDetalhes("tmdb-filme-603", "filme", ambiente, 40)).rejects.toThrow("40 ms");
    await expect(consultarDetalhes("igdb-1; fields *", "jogo", ambiente)).rejects.toThrow("Jogo inválido");
  });
});
