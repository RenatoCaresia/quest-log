import { delay } from "msw";
import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { afterAll, afterEach, beforeAll, expect, it, vi } from "vitest";
import { responderBusca, type NoBacklogDaBusca } from "../rota";
import { fonteDeLivros } from "./google-books";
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
    consultarBacklog: async (ids): Promise<NoBacklogDaBusca> => ({
      noBacklog: ids.includes("gb-livro_1-a") ? { "gb-livro_1-a": "em_andamento" } : {},
      progressos: {},
    }),
  });

  // Assert
  expect(corpo).toMatchObject({
    resultados: [{ id: "gb-livro_1-a", nota: null }],
    noBacklog: { "gb-livro_1-a": "em_andamento" },
  });
});

it.each([
  ["SemChave", undefined, 200],
  ["SemCota", ambiente.GOOGLE_BOOKS_API_KEY, 429],
  ["Proibido", ambiente.GOOGLE_BOOKS_API_KEY, 403],
  ["Erro", ambiente.GOOGLE_BOOKS_API_KEY, 500],
  ["SemResposta", ambiente.GOOGLE_BOOKS_API_KEY, 0],
] as const)("buscarLivros_Google%s_MantemOpenLibrary", async (_, chave, status) => {
  // Arrange
  let pedidos = 0;
  servidor.use(
    http.get(OPEN, () => HttpResponse.json({ docs: [obra] })),
    http.get(GOOGLE, async () => {
      pedidos++;
      if (!status) await delay("infinite");
      return HttpResponse.json({}, { status: status || 200 });
    }),
  );

  // Act
  const livros = await fonteDeLivros(ambiente.OPEN_LIBRARY_CONTACT_EMAIL, chave, 100)("Arkady");

  // Assert
  expect({ ids: livros.map((l) => l.id), pedidos }).toEqual({ ids: ["ol-OL123W"], pedidos: chave ? 1 : 0 });
});

it("buscarLivros_OpenLibraryIndisponivel_MantemVolumeSemExporChave", async () => {
  // Arrange
  let pedido: Request | undefined;
  const imagem = { thumbnail: "http://books.google.com/nao-usar?key=chave-de-teste" };
  servidor.use(
    http.get(OPEN, () => HttpResponse.json({}, { status: 503 })),
    http.get(GOOGLE, ({ request }) => {
      pedido = request;
      return HttpResponse.json({ items: [{ ...comIsbn, volumeInfo: { ...comIsbn.volumeInfo, imageLinks: imagem } }] });
    }),
  );

  // Act
  const livros = await criarFontes(ambiente).livros(titulo);

  // Assert
  const url = new URL(pedido!.url);
  expect(url.searchParams.get("q")).toBe(titulo);
  expect(url.searchParams.get("langRestrict")).toBe("pt");
  expect(url.searchParams.get("printType")).toBe("books");
  expect(pedido!.headers.get("X-Goog-Api-Key")).toBe(ambiente.GOOGLE_BOOKS_API_KEY);
  expect(url.href + JSON.stringify(livros)).not.toContain(ambiente.GOOGLE_BOOKS_API_KEY);
  expect(livros).toMatchObject([{ id: "gb-livro_1-a", capa: "https://books.google.com/books/content?id=livro_1-a&printsec=frontcover&img=1&zoom=1" }]);
});

it("buscarLivros_DuasFontesComErro_FalhaSemExporTermoNemChave", async () => {
  // Arrange
  servidor.use(http.get(OPEN, () => HttpResponse.error()), http.get(GOOGLE, () => HttpResponse.error()));

  // Act
  const busca = criarFontes(ambiente).livros(titulo);

  // Assert
  await expect(busca).rejects.toThrow(/^As duas fontes de livros falharam\.$/);
});

it("buscarLivros_VolumesSemDadosOuSemTitulo_ManterSoLivrosValidos", async () => {
  // Arrange
  const items = [{}, { id: "x" }, { id: "x/y", volumeInfo: volume.volumeInfo }, { id: "semCapa", volumeInfo: { title: titulo } }];
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs: [] })), http.get(GOOGLE, () => HttpResponse.json({ items })));

  // Act
  const livros = await criarFontes(ambiente).livros(titulo);

  // Assert
  expect(livros).toMatchObject([{ id: "gb-semCapa", capa: null, ano: null, autoria: null }]);
});

it("buscarLivros_SemItensNasDuasFontes_ListaVazia", async () => {
  // Arrange
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs: [] })), http.get(GOOGLE, () => HttpResponse.json({ totalItems: 0 })));

  // Act
  const livros = await criarFontes(ambiente).livros(titulo);

  // Assert
  expect(livros).toEqual([]);
});

it("buscarLivros_IsbnAmbiguo_NaoInventaVinculoNemOriginal", async () => {
  // Arrange
  const docs = [obra, { ...obra, key: "/works/OL456W" }];
  servidor.use(
    http.get(OPEN, ({ request }) => HttpResponse.json({ docs: new URL(request.url).searchParams.get("q")?.includes("isbn:") ? docs : [] })),
    http.get(GOOGLE, () => HttpResponse.json({ items: [comIsbn] })),
  );

  // Act
  const livros = await criarFontes(ambiente).livros(titulo);

  // Assert
  expect(livros).toMatchObject([{ id: "gb-livro_1-a", tituloOriginal: null, nota: null }]);
});

it.each([
  ["AutorDiferente", [{ ...obra, title: titulo, author_name: ["Outra pessoa"] }]],
  ["AutorAusente", [{ ...obra, title: titulo, author_name: [] }]],
  ["OutroVolume", [{ ...obra, title: titulo + " 2" }]],
  ["ObrasAmbiguas", [{ ...obra, title: titulo }, { ...obra, title: titulo, key: "/works/OL456W" }]],
] as const)("buscarLivros_%s_MantemSeparados", async (_, docs) => {
  // Arrange
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs })), http.get(GOOGLE, () => HttpResponse.json({ items: [volume] })));

  // Act
  const livros = await criarFontes(ambiente).livros(titulo);

  // Assert
  expect(livros).toHaveLength(docs.length + 1);
});

it("buscarLivros_TermoSoNaDescricao_NaoMostraOutroLivro", async () => {
  // Arrange
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs: [] })), http.get(GOOGLE, () => HttpResponse.json({ items: [volume] })));

  // Act
  const livros = await criarFontes(ambiente).livros("duna");

  // Assert
  expect(livros).toEqual([]);
});

// Achado em 21/12/2026: com uma fonte só, a busca continua, e o motivo da outra ter falhado se perdia.
it.each([
  ["GoogleComErro", 403, 200, [["Google Books", "www.googleapis.com respondeu HTTP 403"]]],
  ["OpenLibraryComErro", 200, 503, [["Open Library", "openlibrary.org respondeu HTTP 503"]]],
  ["AsDuasComErro", 429, 503, [["Google Books", "www.googleapis.com respondeu HTTP 429"], ["Open Library", "openlibrary.org respondeu HTTP 503"]]],
  ["NenhumaComErro", 200, 200, []],
] as const)("buscarLivros_%s_RegistraOMotivoDeCadaFonte", async (_, google, open, registros) => {
  // Arrange
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  servidor.use(
    http.get(GOOGLE, () => HttpResponse.json({ items: [volume] }, { status: google })),
    http.get(OPEN, () => HttpResponse.json({ docs: [] }, { status: open })),
  );

  // Act
  await criarFontes(ambiente).livros(titulo).catch(() => {});

  // Assert: só o endereço e o status, sem o termo nem a chave
  expect(log.mock.calls).toHaveLength(registros.length);
  for (const [fonte, mensagem] of registros) expect(log).toHaveBeenCalledWith(`[Busca] ${fonte} fora do ar`, { mensagem });
  log.mockRestore();
});

it("buscarLivros_SemChaveDoGoogle_RegistraUmaVezSoQueElaFalta", async () => {
  // Arrange
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs: [] })));
  const { livros } = criarFontes({ ...ambiente, GOOGLE_BOOKS_API_KEY: undefined });

  // Act: duas buscas no mesmo servidor
  await livros(titulo);
  await livros(titulo);

  // Assert
  expect(log).toHaveBeenCalledExactlyOnceWith("[Busca] Google Books fora do ar", { mensagem: "Falta GOOGLE_BOOKS_API_KEY. Veja o .env.example." });
  log.mockRestore();
});

it("buscarLivros_ChaveMalColada_NaoVaiParaORegistro", async () => {
  // Arrange: com uma quebra de linha no meio, o fetch recusa o cabeçalho e repete o valor dele no erro
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  servidor.use(http.get(OPEN, () => HttpResponse.json({ docs: [] })));
  const chave = "chave-de\n-teste";

  // Act
  await criarFontes({ ...ambiente, GOOGLE_BOOKS_API_KEY: chave }).livros(titulo);

  // Assert
  expect(log).toHaveBeenCalledOnce();
  const registro = JSON.stringify(log.mock.calls);
  expect(registro).toContain("Google Books fora do ar");
  for (const parte of chave.split("\n")) expect(registro).not.toContain(parte);
  log.mockRestore();
});
