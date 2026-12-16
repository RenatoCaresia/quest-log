import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import buscaVazia from "../../../../tests/fixtures/openlibrary/busca-vazia.json";
import livrosGrandeSertao from "../../../../tests/fixtures/openlibrary/livros-grande-sertao.json";
import livrosDuna from "../../../../tests/fixtures/openlibrary/livros-duna.json";
import livrosPatrickRothfuss from "../../../../tests/fixtures/openlibrary/livros-patrick-rothfuss.json";
import livrosTresCorpos from "../../../../tests/fixtures/openlibrary/livros-tres-corpos.json";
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
    const segundo = converterLivrosDaOpenLibrary(resposta, "duna")[1];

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
  // Pelo id, e não pela posição: a posição muda quando um livro da resposta sai pela regra das palavras.
  it.each([
    ["OL16450971W", { autoria: "Brian Herbert", nota: 3.8 }],
    ["OL25310926W", { titulo: "DUNA", nota: null }],
    ["OL14961043W", { nota: null }],
    ["OL303170W", { capa: null, nota: null }],
  ])("converterLivrosDaOpenLibrary_Livro%s_%j", (id, esperado) => {
    // Act
    const livro = converterLivrosDaOpenLibrary(livrosDuna, "duna").find((resultado) => resultado.id === `ol-${id}`);

    // Assert
    expect(livro).toMatchObject(esperado);
  });

  it("converterLivrosDaOpenLibrary_BuscaVazia_NenhumResultado", () => {
    // Arrange: a resposta vazia do spike S0-08
    const resposta = buscaVazia;

    // Act
    const resultados = converterLivrosDaOpenLibrary(resposta, "duna");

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

// As respostas reais, com a edição que combina com a busca.
describe("converterLivrosDaOpenLibrary, respostas reais", () => {
  it("converterLivrosDaOpenLibrary_RespostaRealDuna_SaemOsQueNaoTemAVerEFicamDez", () => {
    // Arrange: 20 livros; saem "Born a Crime" e os "d'una", e "Dune" fica pela edição "Duna"
    const resposta = livrosDuna;

    // Act
    const titulos = converterLivrosDaOpenLibrary(resposta, "duna").map((livro) => livro.titulo);

    // Assert
    expect(titulos).toEqual([
      "Sisterhood of Dune",
      "Dune",
      "DUNA",
      "Casa na duna",
      "Penny and Pup",
      "Chapterhouse Dune",
      "Heretics of Dune",
      "House Atreides (Prelude to Dune)",
      "Asīṃ dūṇa sawāi hoi",
      "God Emperor of Dune",
    ]);
  });

  it("converterLivrosDaOpenLibrary_RespostaRealGrandeSertaoVeredas_OLivroDoGuimaraesRosaContinua", () => {
    // Arrange: a Open Library guarda o livro como "Grande sertão", sem o "veredas"
    const resposta = livrosGrandeSertao;

    // Act
    const [primeiro] = converterLivrosDaOpenLibrary(resposta, "Grande Sertão Veredas");

    // Assert
    // (o autor vem da Open Library com os acentos decompostos, por isso o normalize)
    expect(primeiro).toMatchObject({ id: "ol-OL1756937W", titulo: "Grande sertão" });
    expect(primeiro?.autoria?.normalize("NFC")).toBe("João Guimarães Rosa");
  });
});

// A regra "o livro aparece com o título em português, quando há uma edição" (QL-02, 16/12/2026).
describe("converterLivrosDaOpenLibrary, o título em português", () => {
  it("converterLivrosDaOpenLibrary_ObraEmChinesComEdicaoEmPortugues_TituloEmPortuguesEOOriginal", () => {
    // Arrange: a resposta real, em que a obra se chama "三体"
    const resposta = livrosTresCorpos;

    // Act
    const [primeiro] = converterLivrosDaOpenLibrary(resposta, "o problema dos três corpos");

    // Assert
    expect(primeiro).toMatchObject({
      id: "ol-OL17267881W",
      titulo: "O Problema dos Três Corpos",
      tituloOriginal: "三体",
    });
  });

  it.each([
    ["só a edição em inglês", "Piranesi", { title: "Piranesi", language: ["eng"] }],
    ["só a edição em espanhol", "Dune Messiah", { title: "El mesías de Dune", language: ["spa"] }],
    ["uma edição sem a língua", "Narrow Road Between Desires", { title: "A estrada estreita" }],
    ["uma edição sem título", "O Senhor dos Anéis", { language: ["por"] }],
    ["uma edição de título em branco", "Dune", { title: " ", language: ["por"] }],
    ["nenhuma edição", "Dune", null],
    ["a edição em português com o mesmo título", "Dom Casmurro", { title: "Dom casmurro", language: ["por"] }],
    ["a edição em português com um subtítulo a mais", "O Senhor dos Anéis", { title: "O Senhor dos Anéis: As Duas Torres", language: ["por"] }],
    ["a edição em português com o título mais curto", "Grande sertão: veredas", { title: "Grande sertão", language: ["por"] }],
  ])("converterLivrosDaOpenLibrary_ObraCom%s_TituloDaObraSemOriginal", (_, obra, edicao) => {
    // Arrange
    const resposta = {
      docs: [{ key: "/works/OL1W", title: obra, editions: { docs: edicao ? [{ key: "/books/OL1M", ...edicao }] : [] } }],
    };

    // Act
    const [livro] = converterLivrosDaOpenLibrary(resposta, obra);

    // Assert
    expect(livro).toMatchObject({ titulo: obra, tituloOriginal: null });
  });

  it.each([
    // "Duna" começa com as letras de "Dun", mas é outra palavra.
    ["as primeiras letras iguais", "Dun", { title: "Duna", language: ["por"] }],
    ["uma edição em duas línguas", "The Little Prince", { title: "O Pequeno Príncipe", language: ["eng", "por"] }],
    ["o começo igual e o resto diferente", "Harry Potter and the Chamber of Secrets", { title: "Harry Potter e a Câmara Secreta", language: ["por"] }],
  ])("converterLivrosDaOpenLibrary_ObraCom%s_TituloEmPortugues", (_, obra, edicao) => {
    // Arrange
    const resposta = { docs: [{ key: "/works/OL1W", title: obra, editions: { docs: [{ key: "/books/OL1M", ...edicao }] } }] };

    // Act
    const [livro] = converterLivrosDaOpenLibrary(resposta, edicao.title);

    // Assert
    expect(livro).toMatchObject({ titulo: edicao.title, tituloOriginal: obra });
  });

  it("converterLivrosDaOpenLibrary_RespostaRealPeloAutor_SoOsQueTemEdicaoEmPortuguesMudamDeTitulo", () => {
    // Arrange: a busca pelo autor traz edições em português, em espanhol, em francês e sem a língua
    const resposta = livrosPatrickRothfuss;

    // Act
    const titulos = converterLivrosDaOpenLibrary(resposta, "patrick rothfuss").map(({ titulo, tituloOriginal }) => [titulo, tituloOriginal]);

    // Assert
    expect(titulos.slice(0, 4)).toEqual([
      ["O Temor do sábio", "The Wise Man’s Fear"],
      ["O nome do vento", "The Name of the Wind"],
      ["A Slow Regard of Silent Things", null],
      ["The Adventures of the Princess and Mr. Whiffle - The Thing Beneath the Bed", null],
    ]);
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
    expect(resultados).toEqual(converterLivrosDaOpenLibrary(livrosDuna, "duna"));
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
      linguaPreferida: parametros.get("lang"),
      identificacao,
    }).toEqual({
      termo: "grande sertão",
      campos: "key,title,author_name,first_publish_year,cover_i,ratings_average,ratings_count,editions,editions.key,editions.title,editions.language",
      limite: "20",
      linguaPreferida: "pt",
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
