import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
import { responderBusca } from "../rota";
import { criarFontes } from "./servidor";

const GOOGLE = "https://www.googleapis.com/books/v1/volumes";
const OPEN = "https://openlibrary.org/search.json";
const servidor = setupServer();
beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

const ambiente = { OPEN_LIBRARY_CONTACT_EMAIL: "contato@exemplo.test", GOOGLE_BOOKS_API_KEY: "chave-de-teste" };
const titulo = "Uma memória chamada império";
const volume = {
  id: "livro_1-a",
  volumeInfo: { title: titulo, authors: ["Arkady Martine"], publishedDate: "2024-01-01", averageRating: 5, ratingsCount: 10, pageCount: 512 },
};

it("buscarLivros_SoGoogleEncontraATraducao_VolumeSemNotaPublica", async () => {
  // Arrange
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs: [] })), http.get(GOOGLE, () => HttpResponse.json({ items: [volume] })));

  // Act
  const livros = await criarFontes(ambiente).livros(titulo.toLowerCase());

  // Assert
  expect(livros).toMatchObject([{ id: "gb-livro_1-a", midia: "livro", titulo, autoria: "Arkady Martine", ano: 2024, tituloOriginal: null, nota: null }]);
});

const obra = {
  key: "/works/OL123W", title: "A Memory Called Empire", author_name: ["Arkady Martine"],
  isbn: ["0306406152"], ratings_average: 4.2, ratings_count: 6,
};
const comIsbn = {
  ...volume,
  volumeInfo: { ...volume.volumeInfo, industryIdentifiers: [{ type: "ISBN_13", identifier: "978-0-306-40615-7" }] },
};

it("buscarLivros_TituloSoNoGoogleEIsbnEquivalente_LigaAObraOriginal", async () => {
  // Arrange
  servidor.use(
    http.get(GOOGLE, () => HttpResponse.json({ items: [comIsbn] })),
    http.get(OPEN, ({ request }) => {
      const q = new URL(request.url).searchParams.get("q");
      return HttpResponse.json({ docs: q?.includes("isbn:") && q.includes("0306406152") ? [obra] : [] });
    }),
  );

  // Act
  const livros = await criarFontes(ambiente).livros(titulo);

  // Assert
  expect(livros).toMatchObject([{ id: "ol-OL123W", titulo, tituloOriginal: obra.title, nota: 4.2 }]);
});

it("buscarLivros_ParUnicoComMesmoTituloEAutor_UmaSoObra", async () => {
  // Arrange
  const traduzida = { ...obra, title: "UMA  MEMORIA CHAMADA IMPERIO" };
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs: [traduzida] })), http.get(GOOGLE, () => HttpResponse.json({ items: [volume] })));

  // Act
  const livros = await criarFontes(ambiente).livros(titulo);

  // Assert
  expect(livros.map(({ id }) => id)).toEqual(["ol-OL123W"]);
});

it("responderBusca_VolumeSalvoAntesDoVinculo_MantemAFichaDoVolume", async () => {
  // Arrange
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs: [obra] })), http.get(GOOGLE, () => HttpResponse.json({ items: [comIsbn] })));
  const vazia = async () => [];
  const { livros } = criarFontes(ambiente);

  // Act
  const { corpo } = await responderBusca({
    logado: true, termo: titulo, fontes: () => ({ filmes: vazia, jogos: vazia, series: vazia, livros }),
    consultarBacklog: async (ids) => ({
      noBacklog: ids.includes("gb-livro_1-a") ? { ["gb-livro_1-a"]: "em_andamento" as const } : {},
      progressos: {},
    }),
  });

  // Assert
  expect(corpo).toMatchObject({
    resultados: [{ id: "gb-livro_1-a", nota: null }],
    noBacklog: { "gb-livro_1-a": "em_andamento" },
  });
});
