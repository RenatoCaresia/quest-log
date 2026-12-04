import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import buscaVazia from "../../../../tests/fixtures/openlibrary/busca-vazia.json";
import livrosDuna from "../../../../tests/fixtures/openlibrary/livros-duna.json";
import { converterLivrosDaOpenLibrary, fonteDeLivrosDaOpenLibrary } from "./openlibrary";

// O MSW responde no lugar da Open Library: nenhum teste chama a API real.
const API = "https://openlibrary.org/search.json";
const servidor = setupServer();

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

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

// A regra "filmes, séries e livros têm a ver com o que busquei" (QL-02, 04/12/2026).
describe("converterLivrosDaOpenLibrary, o que não aparece", () => {
  it("converterLivrosDaOpenLibrary_SemAPalavraNoTituloNaEdicaoNemNoAutor_NaoAparece", () => {
    // Arrange: a Open Library acha "Born a Crime" buscando "duna" por outro dado de uma edição
    const resposta = {
      docs: [
        {
          key: "/works/OL17824318W",
          title: "Born a Crime",
          author_name: ["Trevor Noah"],
          editions: { docs: [{ key: "/books/OL32019433M", title: "Prohibit néixer" }] },
        },
      ],
    };

    // Act
    const resultados = converterLivrosDaOpenLibrary(resposta, "duna");

    // Assert
    expect(resultados).toEqual([]);
  });
});

describe("fonteDeLivrosDaOpenLibrary", () => {
  it("fonteDeLivrosDaOpenLibrary_BuscaDuna_ResultadosConvertidos", async () => {
    // Arrange
    servidor.use(http.get(API, () => HttpResponse.json(livrosDuna)));
    const buscarLivros = fonteDeLivrosDaOpenLibrary("contato@exemplo.test");

    // Act
    const resultados = await buscarLivros("duna");

    // Assert
    expect(resultados).toEqual(converterLivrosDaOpenLibrary(livrosDuna));
  });

  it("fonteDeLivrosDaOpenLibrary_QualquerBusca_PedidoIdentificadoComOsCampos", async () => {
    // Arrange: guarda o pedido que chegou à "Open Library"
    let enderecoPedido = "";
    let identificacao: string | null = null;
    servidor.use(
      http.get(API, ({ request }) => {
        enderecoPedido = request.url;
        identificacao = request.headers.get("user-agent");
        return HttpResponse.json(buscaVazia);
      }),
    );

    // Act
    await fonteDeLivrosDaOpenLibrary("contato@exemplo.test")("grande sertão");

    // Assert: a Open Library libera mais pedidos para apps que se identificam
    const parametros = new URL(enderecoPedido).searchParams;
    expect({
      termo: parametros.get("q"),
      campos: parametros.get("fields"),
      limite: parametros.get("limit"),
      identificacao,
    }).toEqual({
      termo: "grande sertão",
      campos: "key,title,author_name,first_publish_year,cover_i,ratings_average,ratings_count",
      limite: "10",
      identificacao: "QuestLog/0.1 (contato@exemplo.test)",
    });
  });

  it("fonteDeLivrosDaOpenLibrary_PassaDoTempoLimite_Falha", async () => {
    // Arrange: a Open Library nunca responde
    servidor.use(http.get(API, () => delay("infinite").then(() => HttpResponse.json(buscaVazia))));

    // Act: 50 ms no teste, no lugar dos 5 s de verdade
    const busca = fonteDeLivrosDaOpenLibrary("contato@exemplo.test", 50)("duna");

    // Assert
    await expect(busca).rejects.toThrow("openlibrary.org demorou mais de 50 ms");
  });

  it("fonteDeLivrosDaOpenLibrary_Resposta500_Falha", async () => {
    // Arrange
    servidor.use(http.get(API, () => HttpResponse.json({}, { status: 500 })));

    // Act
    const busca = fonteDeLivrosDaOpenLibrary("contato@exemplo.test")("duna");

    // Assert: o orquestrador transforma a falha em aviso de fora do ar
    await expect(busca).rejects.toThrow("openlibrary.org respondeu HTTP 500");
  });
});
