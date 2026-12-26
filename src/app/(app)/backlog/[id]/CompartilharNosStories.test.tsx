import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Ambiente } from "@/lib/story/compartilhar";
import { CompartilharNosStories } from "./CompartilharNosStories";

function png() {
  return new Response("png", { headers: { "Content-Type": "image/png" } });
}

const item = { idNaFonte: "tmdb-filme-603", titulo: "Matrix", nota: 9 };
const botao = (name: string) => screen.getByRole("button", { name });

function montar(opcoes: Partial<Ambiente> = {}) {
  const ambiente: Ambiente = {
    navegador: { canShare: () => true, share: vi.fn(async () => {}) },
    buscar: vi.fn(async () => png()),
    esperarGravacoes: async () => true,
    ...opcoes,
  };
  const usuario = userEvent.setup();
  const props = { ...item, ambiente: () => ambiente };
  const tela = render(<CompartilharNosStories {...props} />);
  const abrir = () => usuario.click(botao("Compartilhar"));
  return { usuario, abrir, ambiente, mudarNota: () => tela.rerender(<CompartilharNosStories {...props} nota={7} />) };
}

describe("CompartilharNosStories", () => {
  beforeEach(() => {
    class UrlDeTeste extends URL {
      static createObjectURL = vi.fn(() => "blob:previa");
      static revokeObjectURL = vi.fn();
    }
    vi.stubGlobal("URL", UrlDeTeste);
  });
  afterEach(() => { vi.unstubAllGlobals(); });

  it("compartilharNosStories_Abrir_UmBotaoEOPngDaPreviaSoNoSegundoToque", async () => {
    // Arrange
    const { usuario, ambiente, abrir } = montar();
    expect(screen.getAllByRole("button")).toHaveLength(1);
    expect(ambiente.buscar).not.toHaveBeenCalled();

    // Act
    await abrir();
    expect(await screen.findByRole("img")).toHaveAttribute("src", "blob:previa");
    expect(screen.getByRole("link", { name: "Salvar imagem" })).toHaveAttribute("href", "blob:previa");
    expect(ambiente.navegador.share).not.toHaveBeenCalled();
    await usuario.click(botao("Compartilhar com…"));

    // Assert
    const arquivo = vi.mocked(URL.createObjectURL).mock.calls[0][0];
    expect(vi.mocked(ambiente.navegador.share!).mock.calls[0][0]?.files?.[0]).toBe(arquivo);
    expect(ambiente.navegador.share).toHaveBeenCalledWith({ files: [arquivo] });
    await usuario.click(botao("Fechar"));
    await waitFor(() => expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:previa"));
  });

  it("compartilharNosStories_RespostaAtrasada_NaoSubstituiANotaNova", async () => {
    let liberar!: (resposta: Response) => void;
    const primeira = new Promise<Response>((resolve) => { liberar = resolve; });
    const buscar = vi.fn(async () => png()).mockReturnValueOnce(primeira);
    const { abrir, mudarNota } = montar({ buscar });
    await abrir();
    await waitFor(() => expect(buscar).toHaveBeenCalledOnce());
    expect(screen.getByRole("status")).toHaveTextContent("Preparando imagem…");
    mudarNota();
    await screen.findByRole("img");
    await act(async () => { liberar(png()); });
    expect(URL.createObjectURL).toHaveBeenCalledTimes(1);
  });

  it("compartilharNosStories_Cancelou_SilenciosoEFalhaRealPermiteTentarNovamente", async () => {
    const share = vi.fn(async () => {}).mockRejectedValueOnce(new DOMException("cancelou", "AbortError")).mockRejectedValueOnce(new Error());
    const { abrir, usuario } = montar({ navegador: { canShare: () => true, share } });
    await abrir();
    const enviar = await screen.findByRole("button", { name: "Compartilhar com…" });
    await usuario.click(enviar);
    expect(screen.queryByRole("alert")).toBeNull();
    await usuario.click(enviar);
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível abrir o menu");
    await usuario.click(enviar);
    expect(share).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("compartilharNosStories_SemMenu_CopiaOArquivo", async () => {
    const copiar = vi.fn(async () => {});
    const { abrir, usuario } = montar({ navegador: {}, copiar });
    await abrir();
    await usuario.click(await screen.findByRole("button", { name: "Copiar imagem" }));
    expect(copiar).toHaveBeenCalledWith(vi.mocked(URL.createObjectURL).mock.calls[0][0]);
  });

  it("compartilharNosStories_LinkComOMouse_CopiaOEnderecoPublico", async () => {
    const copiarTexto = vi.fn(async () => {});
    const { abrir, usuario } = montar({ copiarTexto });
    await abrir();
    await usuario.click(botao("Copiar link"));
    expect(copiarTexto).toHaveBeenCalledWith("http://localhost:3000/obra/tmdb-filme-603");
    expect(botao("Link copiado")).toBeVisible();
  });

  it("compartilharNosStories_LinkComODedo_AbreOMenuDoAparelhoSemAImagem", async () => {
    const share = vi.fn(async () => {}).mockRejectedValueOnce(new DOMException("cancelou", "AbortError"));
    const { abrir, usuario } = montar({ navegador: { canShare: () => true, share }, noToque: true });
    await abrir();
    await usuario.click(botao("Enviar link"));
    expect(screen.queryByRole("alert")).toBeNull();
    await usuario.click(botao("Enviar link"));
    expect(share).toHaveBeenLastCalledWith({ title: "Matrix", url: "http://localhost:3000/obra/tmdb-filme-603" });
  });

  it("compartilharNosStories_LinkNaoCopiou_MostraOEnderecoParaCopiarAMao", async () => {
    const { abrir, usuario } = montar({ copiarTexto: async () => { throw new Error(); } });
    await abrir();
    await usuario.click(botao("Copiar link"));
    expect(await screen.findByRole("alert")).toHaveTextContent("http://localhost:3000/obra/tmdb-filme-603");
  });

  it("compartilharNosStories_FalhaAoGerar_TentaDeNovoESoOfereceSalvarQuandoNecessario", async () => {
    const buscar = vi.fn(async () => png()).mockResolvedValueOnce(new Response(null, { status: 500 }));
    const { abrir, usuario } = montar({ buscar, navegador: {} });
    await abrir();
    expect(await screen.findByRole("alert")).toHaveTextContent("Não foi possível preparar a imagem.");
    await usuario.click(botao("Tentar novamente"));
    expect(await screen.findByRole("link", { name: "Salvar imagem" })).toHaveAttribute("download", "quest-log-matrix.png");
    expect(screen.queryByRole("button", { name: /Copiar imagem|Compartilhar com/ })).toBeNull();
  });

  it("compartilharNosStories_FraseOpcional_LimpaEEsqueceAoFechar", async () => {
    const { abrir, usuario, ambiente } = montar();
    await abrir();
    const campo = screen.getByRole("textbox", { name: "Frase (opcional)" });
    expect(campo).toHaveAttribute("maxlength", "80");
    await usuario.type(campo, "Gostei!");
    await waitFor(() => expect(ambiente.buscar).toHaveBeenCalledWith("/api/story/tmdb-filme-603", expect.objectContaining({ method: "POST" })));
    await usuario.click(botao("Limpar frase"));
    expect(campo).toHaveValue("");
    await usuario.type(campo, "Só agora");
    await usuario.click(botao("Fechar"));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await abrir();
    expect(screen.getByRole("textbox")).toHaveValue("");
  });
});
