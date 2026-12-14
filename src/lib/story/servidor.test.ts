import { describe, expect, it, vi } from "vitest";
import { capaEmDados } from "./servidor";

// A capa do card de story: docs/features/ql-09-compartilhar.feature.
function resposta(corpo: string, tipo: string, status = 200) {
  return new Response(corpo, { status, headers: { "content-type": tipo } });
}

describe("capaEmDados", () => {
  it("capaEmDados_ImagemJpeg_ViraDataUrl", async () => {
    // Arrange
    const buscar = vi.fn(async () => resposta("abc", "image/jpeg"));

    // Act
    const capa = await capaEmDados("https://image.tmdb.org/t/p/w500/capa.jpg", buscar);

    // Assert
    expect(capa).toBe(`data:image/jpeg;base64,${Buffer.from("abc").toString("base64")}`);
  });

  it.each([
    ["erro 404", () => resposta("", "image/jpeg", 404)],
    ["sem ser imagem", () => resposta("<html>", "text/html")],
    ["um svg", () => resposta("<svg/>", "image/svg+xml")],
    ["tempo esgotado", () => Promise.reject(new DOMException("tempo", "TimeoutError"))],
  ])("capaEmDados_%s_SemCapa", async (_caso, responder) => {
    // Arrange
    const buscar = vi.fn(async () => responder());

    // Act
    const capa = await capaEmDados("https://image.tmdb.org/t/p/w500/capa.jpg", buscar);

    // Assert
    expect(capa).toBeNull();
  });

  it("capaEmDados_SemEndereco_NemBusca", async () => {
    // Arrange
    const buscar = vi.fn();

    // Act
    const capa = await capaEmDados(null, buscar);

    // Assert
    expect(capa).toBeNull();
    expect(buscar).not.toHaveBeenCalled();
  });
});
