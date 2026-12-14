import { describe, expect, it, vi } from "vitest";
import { compartilharCard, type Ambiente } from "./compartilhar";

// "No celular, o card abre o menu de compartilhar; no computador, ele é baixado" em
// docs/features/ql-09-compartilhar.feature.
function ambiente(mudancas: Partial<Ambiente> = {}): Ambiente {
  return {
    celular: true,
    navegador: { canShare: () => true, share: vi.fn(async () => {}) },
    buscar: vi.fn(async () => new Response("png", { status: 200, headers: { "content-type": "image/png" } })),
    baixar: vi.fn(),
    esperarGravacoes: vi.fn(async () => true),
    ...mudancas,
  };
}

describe("compartilharCard", () => {
  it("compartilharCard_CelularQueCompartilha_AbreOMenuComOPng", async () => {
    // Arrange
    const celular = ambiente();

    // Act
    const resultado = await compartilharCard("tmdb-filme-603", "Matrix", celular);

    // Assert
    expect(resultado).toBe("compartilhado");
    expect(celular.buscar).toHaveBeenCalledWith("/api/story/tmdb-filme-603");
    const [dados] = vi.mocked(celular.navegador.share!).mock.calls[0];
    const [arquivo] = dados.files!;
    expect([arquivo.name, arquivo.type]).toEqual(["quest-log-matrix.png", "image/png"]);
    expect(celular.baixar).not.toHaveBeenCalled();
  });

  it("compartilharCard_FechaOMenu_CanceladoSemBaixar", async () => {
    // Arrange
    const celular = ambiente({ navegador: { canShare: () => true, share: vi.fn(async () => Promise.reject(new DOMException("fechou", "AbortError"))) } });

    // Act
    const resultado = await compartilharCard("tmdb-filme-603", "Matrix", celular);

    // Assert
    expect(resultado).toBe("cancelado");
    expect(celular.baixar).not.toHaveBeenCalled();
  });

  it.each([
    ["o celular que não compartilha imagens", { celular: true, navegador: { canShare: () => false, share: vi.fn() } }],
    ["o celular sem o menu", { celular: true, navegador: {} }],
    ["o menu que não abre", { celular: true, navegador: { canShare: () => true, share: vi.fn(async () => Promise.reject(new DOMException("não", "NotAllowedError"))) } }],
    ["o computador, mesmo que compartilhe", { celular: false, navegador: { canShare: () => true, share: vi.fn() } }],
  ])("compartilharCard_%s_BaixaOCard", async (_caso, mudancas) => {
    // Arrange
    const aqui = ambiente(mudancas);

    // Act
    const resultado = await compartilharCard("tmdb-filme-603", "Matrix", aqui);

    // Assert
    expect(resultado).toBe("baixado");
    expect(vi.mocked(aqui.baixar).mock.calls[0][0].name).toBe("quest-log-matrix.png");
    if (!aqui.celular) expect(aqui.navegador.share).not.toHaveBeenCalled();
  });

  it.each([
    ["o servidor recusa", vi.fn(async () => new Response("", { status: 500 }))],
    ["a rede cai", vi.fn(async () => Promise.reject(new TypeError("rede")))],
  ])("compartilharCard_%s_Falhou", async (_caso, buscar) => {
    // Arrange
    const celular = ambiente({ buscar });

    // Act
    const resultado = await compartilharCard("tmdb-filme-603", "Matrix", celular);

    // Assert
    expect(resultado).toBe("falhou");
    expect(celular.navegador.share).not.toHaveBeenCalled();
    expect(celular.baixar).not.toHaveBeenCalled();
  });

  it("compartilharCard_NotaGravando_EsperaAntesDeGerar", async () => {
    // Arrange
    const ordem: string[] = [];
    const celular = ambiente({
      esperarGravacoes: vi.fn(async () => ordem.push("esperou")),
      buscar: vi.fn(async () => {
        ordem.push("buscou");
        return new Response("png", { status: 200 });
      }),
    });

    // Act
    await compartilharCard("tmdb-filme-603", "Matrix", celular);

    // Assert
    expect(ordem).toEqual(["esperou", "buscou"]);
  });

  it("compartilharCard_IdComBarra_VaiCodificado", async () => {
    // Arrange
    const celular = ambiente();

    // Act
    await compartilharCard("ol-OL1W/../x", "Duna", celular);

    // Assert
    expect(celular.buscar).toHaveBeenCalledWith("/api/story/ol-OL1W%2F..%2Fx");
  });
});
