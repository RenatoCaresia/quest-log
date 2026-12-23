import { afterEach, describe, expect, it, vi } from "vitest";
import { doCatalogo, midiaDe } from "./catalogo";

vi.mock("next/cache", () => ({ cacheLife: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("ficha pública", () => {
  it("aceita apenas os identificadores das quatro mídias", () => {
    expect(["tmdb-filme-1", "tmdb-serie-2", "igdb-3", "ol-OL27482W", "gb-A_x-9"].map(midiaDe))
      .toEqual(["filme", "serie", "jogo", "livro", "livro"]);
    for (const id of ["igdb-1/2", "tmdb-tv-1", "ol-OL1A", "gb-/fora", "gb-" + "x".repeat(158)]) {
      expect(midiaDe(id)).toBeNull();
    }
  });

  it("uma obra redirecionada na Open Library conserva o endereço da avaliação e a edição em português", async () => {
    vi.stubEnv("OPEN_LIBRARY_CONTACT_EMAIL", "teste@example.invalid");
    const pedir = vi.fn()
      .mockResolvedValueOnce(Response.json({ docs: [] }))
      .mockResolvedValueOnce(Response.json({ location: "/works/OL27482W" }))
      .mockResolvedValueOnce(Response.json({ docs: [{
        key: "/works/OL27482W", title: "The Hobbit", author_name: ["J. R. R. Tolkien"], cover_i: 14627509,
        editions: { docs: [{ language: ["por"], title: "O Hobbit" }] },
      }] }));
    vi.stubGlobal("fetch", pedir);
    const livro = await doCatalogo("ol-OL262758W");
    expect(livro).toMatchObject({ id: "ol-OL262758W", titulo: "O Hobbit", autoria: "J. R. R. Tolkien" });
    expect(new URL(pedir.mock.calls[2][0]).searchParams.get("q")).toBe("key:/works/OL27482W");
  });

  it("ignora um redirecionamento para fora do catálogo", async () => {
    vi.stubEnv("OPEN_LIBRARY_CONTACT_EMAIL", "teste@example.invalid");
    const pedir = vi.fn()
      .mockResolvedValueOnce(Response.json({ docs: [] }))
      .mockResolvedValueOnce(Response.json({ location: "https://example.invalid/works/OL27482W" }));
    vi.stubGlobal("fetch", pedir);
    expect(await doCatalogo("ol-OL262758W")).toBeNull();
    expect(pedir).toHaveBeenCalledTimes(2);
  });
});
