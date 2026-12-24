import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

// Sem estes arquivos, o Next mostra a tela dele: branca e em inglês (visto na revisão de 24/12/2026).
describe("as telas de erro", () => {
  it.each(["not-found.tsx", "error.tsx", "(app)/not-found.tsx", "(app)/error.tsx"])("telasDeErro_%s_SaoDoApp", (arquivo) => {
    // Assert
    expect(existsSync(`src/app/${arquivo}`)).toBe(true);
  });

  it("naoEncontrado_EnderecoErrado_EmPortuguesComASaida", async () => {
    // Arrange
    const { default: NaoEncontrado } = await import("./not-found");

    // Act
    render(<NaoEncontrado />);

    // Assert
    expect(screen.getByRole("heading", { level: 1, name: "Fita não encontrada" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para o Início" })).toHaveAttribute("href", "/inicio");
  });

  it("erro_PaginaQuebrou_TentarDeNovoRefazAPagina", async () => {
    // Arrange
    const { default: Erro } = await import("./error");
    const retry = vi.fn();
    render(<Erro error={new Error("quebrou")} retry={retry} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Tentar de novo" }));

    // Assert
    expect(screen.getByRole("heading", { level: 1, name: "A fita enroscou" })).toBeInTheDocument();
    expect(retry).toHaveBeenCalledTimes(1);
  });
});
