import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { Ambiente } from "@/lib/story/compartilhar";
import { CompartilharNosStories } from "./CompartilharNosStories";

// O botão do card de story em docs/features/ql-09-compartilhar.feature.
function ambiente(buscar: Ambiente["buscar"]): () => Ambiente {
  return () => ({
    celular: true,
    navegador: { canShare: () => true, share: vi.fn(async () => {}) },
    buscar,
    baixar: vi.fn(),
    esperarGravacoes: async () => true,
  });
}

/** Uma resposta que só chega quando o teste mandar. */
function respostaSegurada() {
  let soltar!: (resposta: Response) => void;
  const buscar = vi.fn(() => new Promise<Response>((resolver) => (soltar = resolver)));
  return { buscar, soltar: (resposta: Response) => act(async () => soltar(resposta)) };
}

describe("CompartilharNosStories", () => {
  it("compartilharNosStories_Parado_OsDoisNomesUmParaCadaTela", () => {
    // Act
    render(<CompartilharNosStories idNaFonte="tmdb-filme-603" titulo="Matrix" />);

    // Assert
    const botao = screen.getByRole("button");
    expect(botao.querySelector(".md\\:hidden")).toHaveTextContent("Compartilhar nos stories");
    expect(botao.querySelector(".hidden.md\\:inline")).toHaveTextContent("Baixar o card do story");
  });

  it("compartilharNosStories_Gerando_MostraEAvisaESegundoToqueNaoFazNada", async () => {
    // Arrange
    const usuario = userEvent.setup();
    const { buscar, soltar } = respostaSegurada();
    render(<CompartilharNosStories idNaFonte="tmdb-filme-603" titulo="Matrix" ambiente={ambiente(buscar)} />);

    // Act
    await usuario.click(screen.getByRole("button"));
    await usuario.click(screen.getByRole("button"));

    // Assert
    const botao = screen.getByRole("button", { name: "Gerando o card…" });
    expect(botao).toHaveAttribute("aria-disabled", "true");
    expect(screen.getByRole("status")).toHaveTextContent("Gerando o card…");
    expect(buscar).toHaveBeenCalledTimes(1);
    await soltar(new Response("png", { status: 200 }));
    expect(screen.getByRole("button")).not.toHaveAttribute("aria-disabled");
    expect(screen.getByRole("status")).toHaveTextContent("");
  });

  it("compartilharNosStories_Falhou_AvisaEOBotaoVoltaAFuncionar", async () => {
    // Arrange
    const usuario = userEvent.setup();
    const buscar = vi.fn(async () => new Response("", { status: 500 }));
    render(<CompartilharNosStories idNaFonte="tmdb-filme-603" titulo="Matrix" ambiente={ambiente(buscar)} />);

    // Act
    await usuario.click(screen.getByRole("button"));

    // Assert
    expect(await screen.findByRole("alert")).toHaveTextContent("Não deu para gerar o card agora. Tente de novo.");
    await usuario.click(screen.getByRole("button"));
    expect(buscar).toHaveBeenCalledTimes(2);
  });

  it("compartilharNosStories_Compartilhou_SemAviso", async () => {
    // Arrange
    const usuario = userEvent.setup();
    const buscar = vi.fn(async () => new Response("png", { status: 200 }));
    render(<CompartilharNosStories idNaFonte="tmdb-filme-603" titulo="Matrix" ambiente={ambiente(buscar)} />);

    // Act
    await usuario.click(screen.getByRole("button"));

    // Assert
    expect(buscar).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
