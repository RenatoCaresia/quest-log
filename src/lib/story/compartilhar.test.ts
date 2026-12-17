import { describe, expect, it, vi } from "vitest";
import { ERRO_DO_CARD, podeCompartilhar, prepararCard, type Ambiente } from "./compartilhar";

function ambiente(mudancas: Partial<Ambiente> = {}): Ambiente {
  return {
    navegador: { canShare: () => true, share: vi.fn(async () => {}) },
    buscar: vi.fn(async () => new Response("png", { headers: { "Content-Type": "image/png" } })),
    esperarGravacoes: async () => true,
    ...mudancas,
  };
}

const preparar = (a: Ambiente, frase = "", sinal = new AbortController().signal) =>
  prepararCard("filme/1 ?", "Duna", frase, a, sinal);

describe("prepararCard", () => {
  it("prepararCard_NotaPendente_EsperaEPreparaSemEnviar", async () => {
    // Arrange
    let liberar!: (ok: boolean) => void;
    const a = ambiente({ esperarGravacoes: () => new Promise<boolean>((resolver) => { liberar = resolver; }) });

    // Act
    const pedido = preparar(a, "   ");
    expect(a.buscar).not.toHaveBeenCalled();
    liberar(true);
    const arquivo = await pedido;

    // Assert
    expect(a.buscar).toHaveBeenCalledWith("/api/story/filme%2F1%20%3F", expect.not.objectContaining({ body: expect.anything() }));
    expect(arquivo.name).toBe("quest-log-duna.png");
    expect(arquivo.type).toBe("image/png");
    expect(await arquivo.text()).toBe("png");
    expect(a.navegador.share).not.toHaveBeenCalled();
  });

  it("prepararCard_ComFrase_SoNoCorpoDoPedido", async () => {
    const a = ambiente();
    await preparar(a, "  Muito  bom!\n");
    expect(a.buscar).toHaveBeenCalledWith("/api/story/filme%2F1%20%3F", expect.objectContaining({
      method: "POST", body: JSON.stringify({ frase: "Muito bom!" }), cache: "no-store",
    }));
  });

  it("prepararCard_FechouAntesDaGravacao_NaoBusca", async () => {
    const a = ambiente();
    const controle = new AbortController();
    const pedido = preparar(a, "", controle.signal);
    controle.abort();
    await expect(pedido).rejects.toMatchObject({ name: "AbortError" });
    expect(a.buscar).not.toHaveBeenCalled();
  });

  it("prepararCard_GravacaoFalhou_NaoCompartilhaANotaAntiga", async () => {
    const a = ambiente({ esperarGravacoes: async () => false });
    await expect(preparar(a)).rejects.toThrow(ERRO_DO_CARD);
    expect(a.buscar).not.toHaveBeenCalled();
  });

  it.each([new Response(null, { status: 500 }), new Response("html"), new Response(null, { headers: { "Content-Type": "image/png" } })])(
    "prepararCard_RespostaInvalida_NaoEntregaArquivo",
    async (resposta) => {
      await expect(preparar(ambiente({ buscar: async () => resposta }))).rejects.toThrow(ERRO_DO_CARD);
    },
  );
});

describe("podeCompartilhar", () => {
  it("podeCompartilhar_ArquivoAceito_ConsultaOPngReal", async () => {
    const canShare = vi.fn(() => true);
    const a = ambiente({ navegador: { share: vi.fn(), canShare } });
    const arquivo = await preparar(a);
    expect(podeCompartilhar(arquivo, a)).toBe(true);
    expect(canShare).toHaveBeenCalledWith({ files: [arquivo] });
  });

  it("podeCompartilhar_SemSuporteOuComExcecao_NaoOfereceMenu", async () => {
    const arquivo = await preparar(ambiente());
    for (const navegador of [{}, { share: vi.fn() }, { canShare: () => true }, { share: vi.fn(), canShare: () => false },
      { share: vi.fn(), canShare: () => { throw new Error(); } }]) {
      expect(podeCompartilhar(arquivo, ambiente({ navegador }))).toBe(false);
    }
  });
});
