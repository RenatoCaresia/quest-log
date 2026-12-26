import { render } from "@testing-library/react";
import type { ReactElement } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import Image from "./opengraph-image";

// Regra "o link diz qual é a obra" em docs/features/ql-09-compartilhar.feature.
const { doCatalogo, capaDoCard } = vi.hoisted(() => ({ doCatalogo: vi.fn(), capaDoCard: vi.fn() }));
vi.mock("./catalogo", async () => ({ doCatalogo, midiaDe: (await import("@/lib/busca/midia-do-id")).midiaDe }));
vi.mock("@/lib/story/capa", () => ({ capaDoCard }));
// O desenho vira HTML aqui; quem confere o PNG é o ponta a ponta.
vi.mock("next/og", () => ({
  ImageResponse: class { constructor(public desenho: ReactElement, public opcoes: { headers: Record<string, string> }) {} },
}));

const HOBBIT: ResultadoDaBusca = {
  id: "ol-OL262758W", midia: "livro", titulo: "O Hobbit", tituloOriginal: "The Hobbit", ano: 1937,
  autoria: "J. R. R. Tolkien", capa: "https://covers.openlibrary.org/b/id/1-M.jpg", nota: null,
};
const CAPA = "data:image/jpeg;base64,AAAA";

async function gerar(id = HOBBIT.id) {
  const resposta = (await Image({ params: Promise.resolve({ id }) })) as unknown as { desenho: ReactElement; opcoes: { headers: Record<string, string> } };
  return { imagem: render(resposta.desenho).container, cache: resposta.opcoes.headers["Cache-Control"] };
}

describe("a imagem do link", () => {
  beforeEach(() => {
    doCatalogo.mockResolvedValue(HOBBIT);
    capaDoCard.mockResolvedValue(CAPA);
  });

  it("imagemDoLink_ComCapa_ACapaOTituloAMidiaEOAutor", async () => {
    const { imagem, cache } = await gerar();
    expect(imagem.querySelector("[data-capa]")).toHaveAttribute("src", CAPA);
    expect(imagem.querySelector("[data-titulo]")).toHaveTextContent("O Hobbit");
    expect(imagem.querySelector("[data-midia]")).toHaveTextContent("Livro · 1937");
    expect(imagem.querySelector("[data-autoria]")).toHaveTextContent("J. R. R. Tolkien");
    expect(imagem.querySelector("img[alt='Quest Log']")).not.toBeNull();
    expect(cache).toContain("s-maxage=86400");
  });

  it("imagemDoLink_ObraSemCapa_ALetraNoLugarEVaiParaOCache", async () => {
    doCatalogo.mockResolvedValue({ ...HOBBIT, capa: null });
    capaDoCard.mockResolvedValue(null);
    const { imagem, cache } = await gerar();
    expect(imagem.querySelector("[data-sem-capa]")).toHaveTextContent(/^O+$/);
    expect(cache).toContain("s-maxage=86400");
  });

  it.each([["Extraordinário", 1], ["O Extraordinário Mundo de Gumball", 3]])("imagemDoLink_%s_NenhumaPalavraQuebradaAoMeio", async (titulo, linhas) => {
    doCatalogo.mockResolvedValue({ ...HOBBIT, titulo });
    const { imagem } = await gerar();
    const escritas = [...imagem.querySelector("[data-titulo]")!.children].map((linha) => linha.textContent);
    expect(escritas.join(" ")).toBe(titulo);
    expect(escritas.length).toBeLessThanOrEqual(linhas);
  });

  it("imagemDoLink_ACapaNaoVeio_ALetraPorPoucoTempo", async () => {
    capaDoCard.mockResolvedValue(null);
    const { imagem, cache } = await gerar();
    expect(imagem.querySelector("[data-sem-capa]")).not.toBeNull();
    expect(cache).toBe("public, max-age=60");
  });

  it("imagemDoLink_FonteForaDoAr_SoALogoPorPoucoTempo", async () => {
    doCatalogo.mockResolvedValue(null);
    capaDoCard.mockResolvedValue(null);
    const { imagem, cache } = await gerar();
    expect(imagem.querySelectorAll("img")).toHaveLength(1);
    expect(imagem.querySelector("img[alt='Quest Log']")).not.toBeNull();
    expect(cache).toBe("public, max-age=60");
  });

  it("imagemDoLink_EnderecoInvalido_404SemPerguntarAFonte", async () => {
    doCatalogo.mockClear();
    const resposta = await Image({ params: Promise.resolve({ id: "gb-/fora" }) });
    expect(resposta.status).toBe(404);
    expect(doCatalogo).not.toHaveBeenCalled();
  });
});
