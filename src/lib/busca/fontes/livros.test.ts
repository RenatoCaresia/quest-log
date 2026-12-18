import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it } from "vitest";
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
