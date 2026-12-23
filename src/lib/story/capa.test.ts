import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { capaDoCard } from "./capa";

// "A capa do card é a maior que a fonte tem" em docs/features/ql-09-compartilhar.feature.

/** O começo de um PNG e o de um JPEG, com a largura e a altura onde cada formato as guarda. */
function png(largura: number, altura: number) {
  const bytes = Buffer.alloc(24);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(bytes);
  bytes.write("IHDR", 12, "latin1");
  bytes.writeUInt32BE(largura, 16);
  bytes.writeUInt32BE(altura, 20);
  return bytes;
}
function jpeg(largura: number, altura: number, marcador = 0xc0) {
  const quadro = Buffer.from([0xff, marcador, 0, 8, 8, 0, 0, 0, 0, 0]);
  quadro.writeUInt16BE(altura, 5);
  quadro.writeUInt16BE(largura, 7);
  // Antes do quadro, um bloco de dados (APP0) e a tabela de Huffman (C4), que não têm as medidas.
  return Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 4, 1, 2, 0xff, 0xc4, 0, 9, 0, 1, 1, 1, 1, 1, 1]), quadro]);
}
const imagem = (bytes: Buffer, tipo = "image/jpeg") => new Response(new Uint8Array(bytes), { headers: { "content-type": tipo } });
const desvio = (para: string) => new Response(null, { status: 302, headers: { location: para } });
const dados = (bytes: Buffer, tipo = "image/jpeg") => `data:${tipo};base64,${bytes.toString("base64")}`;

const PEQUENA = jpeg(264, 352);
const GRANDE = jpeg(528, 704);
const IGDB = "https://images.igdb.com/igdb/image/upload/t_cover_big/co2lbd.jpg";
const IGDB_MAIOR = "https://images.igdb.com/igdb/image/upload/t_cover_big_2x/co2lbd.jpg";
const GOOGLE = "https://books.google.com/books/content?id=zyT-_1&printsec=frontcover&img=1&zoom=1";
const VOLUME = "https://www.googleapis.com/books/v1/volumes/zyT-_1";
const CHAVE = { GOOGLE_BOOKS_API_KEY: "chave-de-mentira" };

type Resposta = Response | Error;
/** Uma rede de mentira: cada endereço tem a sua resposta, e o que não está nela dá 404. */
function rede(respostas: Record<string, () => Resposta>) {
  return vi.fn(async (endereco: string | URL | Request, opcoes?: RequestInit) => {
    void opcoes;
    const resposta = respostas[String(endereco)]?.() ?? new Response("", { status: 404 });
    if (resposta instanceof Error) throw resposta;
    return resposta;
  });
}
const pedidos = (buscar: ReturnType<typeof rede>) => buscar.mock.calls.map(([endereco]) => String(endereco));

let registro: ReturnType<typeof vi.spyOn>;
beforeEach(() => { registro = vi.spyOn(console, "error").mockImplementation(() => {}); });
afterEach(() => { vi.restoreAllMocks(); });

describe("capaDoCard", () => {
  it.each([
    ["IGDB", IGDB, IGDB_MAIOR],
    ["TMDB", "https://image.tmdb.org/t/p/w342/aB-1_c.jpg", "https://image.tmdb.org/t/p/w780/aB-1_c.jpg"],
    ["OpenLibrary", "https://covers.openlibrary.org/b/id/8231856-M.jpg", "https://covers.openlibrary.org/b/id/8231856-L.jpg"],
  ])("capaDoCard_%s_PedeSoAMaior", async (_fonte, salva, maior) => {
    // Arrange
    const buscar = rede({ [salva]: () => imagem(PEQUENA), [maior]: () => imagem(GRANDE) });
    // Act
    const capa = await capaDoCard(salva, {}, buscar);
    // Assert
    expect(capa).toBe(dados(GRANDE));
    expect(pedidos(buscar)).toEqual([maior]);
    expect(registro).not.toHaveBeenCalled();
  });

  const link = (tamanho: string) => `http://books.google.com/books/publisher/content?id=zyT-_1&img=1&tamanho=${tamanho}`;
  const seguro = (tamanho: string) => link(tamanho).replace("http:", "https:");
  it.each([
    ["todas", ["thumbnail", "small", "medium", "large", "extraLarge"], "large"],
    ["semLarge", ["thumbnail", "small", "medium", "extraLarge"], "extraLarge"],
    ["ateMedium", ["thumbnail", "small", "medium"], "medium"],
    ["ateSmall", ["thumbnail", "small"], "small"],
  ])("capaDoCard_GoogleBooks_%s_AMaiorQueServeComHttps", async (_caso, tamanhos, escolhida) => {
    // Arrange
    const imageLinks = Object.fromEntries(tamanhos.map((tamanho) => [tamanho, link(tamanho)]));
    const buscar = rede({ [VOLUME]: () => Response.json({ volumeInfo: { imageLinks } }), [seguro(escolhida)]: () => imagem(GRANDE) });
    // Act
    const capa = await capaDoCard(GOOGLE, CHAVE, buscar);
    // Assert
    expect(capa).toBe(dados(GRANDE));
    expect(pedidos(buscar)).toEqual([VOLUME, seguro(escolhida)]);
    // A chave vai no cabeçalho do pedido à API, e nunca no da imagem.
    expect(new Headers(buscar.mock.calls[0][1]?.headers).get("x-goog-api-key")).toBe(CHAVE.GOOGLE_BOOKS_API_KEY);
    expect(buscar.mock.calls[1][1]?.headers).toBeUndefined();
  });

  it.each([
    ["semChave", {}, () => new Response("", { status: 500 }), [GOOGLE]],
    ["apiRecusa", CHAVE, () => new Response("", { status: 429 }), [VOLUME, GOOGLE]],
    ["semCapaMaior", CHAVE, () => Response.json({ volumeInfo: { imageLinks: { thumbnail: GOOGLE } } }), [VOLUME, GOOGLE]],
    ["semVolumeInfo", CHAVE, () => Response.json({}), [VOLUME, GOOGLE]],
    ["enderecoDeFora", CHAVE, () => Response.json({ volumeInfo: { imageLinks: { large: "https://exemplo.invalid/a.jpg" } } }), [VOLUME, GOOGLE]],
  ])("capaDoCard_GoogleBooks_%s_FicaComASalva", async (_caso, ambiente, volume, esperados) => {
    // Arrange
    const buscar = rede({ [VOLUME]: volume, [GOOGLE]: () => imagem(PEQUENA) });
    // Act
    const capa = await capaDoCard(GOOGLE, ambiente, buscar);
    // Assert
    expect(capa).toBe(dados(PEQUENA));
    expect(pedidos(buscar)).toEqual(esperados);
  });

  it.each<[string, () => Resposta]>([
    ["erro404", () => new Response("", { status: 404 })],
    ["semRede", () => new TypeError("fetch failed")],
    ["tempoEsgotado", () => new DOMException("tempo", "TimeoutError")],
    ["pagina", () => imagem(GRANDE, "text/html")],
    ["svg", () => imagem(GRANDE, "image/svg+xml")],
    ["bytesQueNaoSaoImagem", () => imagem(Buffer.from("<html>nada</html>"))],
    ["jpegCortado", () => imagem(GRANDE.subarray(0, 22))],
    ["vazia", () => imagem(Buffer.alloc(0))],
    ["umPixel", () => imagem(png(1, 1), "image/png")],
    ["estreitaDemais", () => imagem(jpeg(39, 704))],
    ["baixaDemais", () => imagem(jpeg(528, 39))],
    ["largaDemais", () => imagem(jpeg(4001, 704))],
    ["altaDemais", () => imagem(jpeg(528, 4001))],
    ["pesadaDemais", () => imagem(Buffer.concat([GRANDE, Buffer.alloc(5 * 1024 * 1024 + 1 - GRANDE.length)]))],
    ["desvioParaFora", () => desvio("https://exemplo.invalid/capa.jpg")],
    ["desvioSemHttps", () => desvio(IGDB_MAIOR.replace("https", "http"))],
    ["desvioSemFim", () => desvio(IGDB_MAIOR)],
    ["desvioSemDestino", () => new Response(null, { status: 302 })],
  ])("capaDoCard_AMaiorFalha_%s_FicaComASalva", async (_caso, falha) => {
    // Arrange
    const buscar = rede({ [IGDB_MAIOR]: falha, [IGDB]: () => imagem(PEQUENA) });
    // Act
    const capa = await capaDoCard(IGDB, {}, buscar);
    // Assert
    expect(capa).toBe(dados(PEQUENA));
    expect(pedidos(buscar).filter((endereco) => endereco.includes("exemplo") || endereco.startsWith("http:"))).toEqual([]);
    expect(registro).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["png", png(40, 40), "image/png"],
    ["jpegProgressivo", jpeg(4000, 4000, 0xc2), "image/jpeg"],
    ["pesoNoLimite", Buffer.concat([GRANDE, Buffer.alloc(5 * 1024 * 1024 - GRANDE.length)]), "image/jpeg; charset=binary"],
  ])("capaDoCard_NoLimite_%s_Vale", async (_caso, bytes, tipo) => {
    // Act
    const capa = await capaDoCard(IGDB, {}, rede({ [IGDB_MAIOR]: () => imagem(bytes, tipo) }));
    // Assert
    expect(capa === dados(bytes, tipo.split(";")[0])).toBe(true);
  });

  it("capaDoCard_OpenLibraryDesviaParaOArchive_Segue", async () => {
    // Arrange: o caminho real de uma capa antiga.
    const maior = "https://covers.openlibrary.org/b/id/8231856-L.jpg";
    const [arquivo, disco] = ["https://archive.org/download/l_covers_0008/a.jpg", "https://ia802809.us.archive.org/a.jpg"];
    const buscar = rede({ [maior]: () => desvio(arquivo), [arquivo]: () => desvio(disco), [disco]: () => imagem(GRANDE) });
    // Act
    const capa = await capaDoCard("https://covers.openlibrary.org/b/id/8231856-M.jpg", {}, buscar);
    // Assert
    expect(capa).toBe(dados(GRANDE));
    expect(buscar.mock.calls.every(([, opcoes]) => opcoes?.redirect === "manual" && opcoes.signal instanceof AbortSignal)).toBe(true);
  });

  it("capaDoCard_AsDuasFalham_SemCapa", async () => {
    // Act
    const buscar = rede({});
    // Assert
    expect(await capaDoCard(IGDB, {}, buscar)).toBeNull();
    expect(pedidos(buscar)).toEqual([IGDB_MAIOR, IGDB]);
  });

  it.each([
    ["sem endereço", null],
    ["fora das fontes", "https://exemplo.invalid/t_cover_big/a.jpg"],
    ["sem https", IGDB.replace("https", "http")],
    ["nem um endereço", "capa.jpg"],
  ])("capaDoCard_%s_NemBusca", async (_caso, endereco) => {
    // Arrange
    const buscar = rede({});
    // Act
    const capa = await capaDoCard(endereco, CHAVE, buscar);
    // Assert
    expect(capa).toBeNull();
    expect(buscar).not.toHaveBeenCalled();
  });

  it("capaDoCard_CapaDeUmaFonteSemVersaoMaior_UsaASalva", async () => {
    // Arrange: uma medida que o app nunca salvou não vira um palpite.
    const estranha = "https://image.tmdb.org/t/p/original/a.jpg";
    const buscar = rede({ [estranha]: () => imagem(PEQUENA) });
    // Act + Assert
    expect(await capaDoCard(estranha, {}, buscar)).toBe(dados(PEQUENA));
    expect(pedidos(buscar)).toEqual([estranha]);
  });

  it("capaDoCard_AFalhaNoLog_NaoLevaAChaveNemOEndereco", async () => {
    // Act
    await capaDoCard(GOOGLE, CHAVE, rede({ [VOLUME]: () => new Response("", { status: 403 }), [GOOGLE]: () => imagem(PEQUENA) }));
    // Assert
    const texto = JSON.stringify(registro.mock.calls);
    expect(texto).toContain("403");
    expect(texto).not.toMatch(/chave-de-mentira|zyT-_1/);
  });
});
