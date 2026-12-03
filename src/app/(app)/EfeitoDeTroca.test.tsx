import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { EfeitoDeTroca } from "./EfeitoDeTroca";

const navegacao = vi.hoisted(() => ({ caminho: "/inicio" }));
vi.mock("next/navigation", () => ({ usePathname: () => navegacao.caminho }));

// Critérios em docs/features/s2-02-barra-do-app.feature, regra do efeito de troca de tela.
describe("EfeitoDeTroca", () => {
  beforeEach(() => {
    navegacao.caminho = "/inicio";
  });

  it("efeitoDeTroca_PrimeiraPaginaAberta_SemEfeito", () => {
    // Arrange
    render(<EfeitoDeTroca>Olá</EfeitoDeTroca>);

    // Act
    const play = screen.queryByText("▶ PLAY");

    // Assert
    expect(play).not.toBeInTheDocument();
  });

  it("efeitoDeTroca_DepoisDeTrocarDeTela_PlayAparecePraQuemVeMasNaoEhLido", () => {
    // Arrange
    const { rerender } = render(<EfeitoDeTroca>Início</EfeitoDeTroca>);

    // Act
    navegacao.caminho = "/backlog";
    rerender(<EfeitoDeTroca>Backlog</EfeitoDeTroca>);

    // Assert
    expect(screen.getByText("▶ PLAY")).toHaveAttribute("aria-hidden", "true");
  });

  it("efeitoDeTroca_DuasTrocasSeguidas_AsLetrasTocamOEcoDeNovo", () => {
    // Arrange: a classe alterna a cada troca, para a animação recomeçar
    const { rerender } = render(<EfeitoDeTroca>Início</EfeitoDeTroca>);
    navegacao.caminho = "/backlog";
    rerender(<EfeitoDeTroca>Backlog</EfeitoDeTroca>);
    const primeira = screen.getByText("Backlog").className;

    // Act
    navegacao.caminho = "/quests";
    rerender(<EfeitoDeTroca>Quests</EfeitoDeTroca>);
    const segunda = screen.getByText("Quests").className;

    // Assert
    expect(primeira).toContain("sintonia-a");
    expect(segunda).toContain("sintonia-b");
  });
});
