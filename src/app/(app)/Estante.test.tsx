import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Estante } from "./Estante";

const navegacao = vi.hoisted(() => ({ caminho: "/inicio" }));
vi.mock("next/navigation", () => ({ usePathname: () => navegacao.caminho }));
vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

function desenharEstante() {
  render(<Estante perfil={<a href="/perfil">Seu perfil</a>} sair={<button type="submit">Sair</button>} />);
}

// Critérios em docs/features/s2-02-barra-do-app.feature, regra da estante no computador.
describe("Estante", () => {
  beforeEach(() => {
    navegacao.caminho = "/inicio";
  });

  it("estante_Sempre_TemInicioBacklogEQuestsComoLombadas", () => {
    // Arrange
    desenharEstante();

    // Act
    const lombadas = screen.getByRole("navigation", { name: "Principal" });
    const nomes = Array.from(lombadas.querySelectorAll("a")).map((link) => link.textContent);

    // Assert
    expect(nomes).toEqual(["Início", "Backlog", "Quests"]);
  });

  it("estante_NoInicio_LombadaDoInicioEhAPaginaAtual", () => {
    // Arrange
    desenharEstante();

    // Act
    const inicio = screen.getByRole("link", { name: "Início" });

    // Assert
    expect(inicio).toHaveAttribute("aria-current", "page");
  });

  it("estante_NaBusca_NenhumaLombadaAtualEOCampoDestacado", () => {
    // Arrange
    navegacao.caminho = "/busca";
    desenharEstante();

    // Act
    const lombadas = screen.getByRole("navigation", { name: "Principal" }).querySelectorAll("[aria-current]");
    const campo = screen.getByRole("combobox", { name: "Buscar filme, série, jogo ou livro" });

    // Assert
    expect(lombadas).toHaveLength(0);
    expect(campo.closest(".campo-de-busca")).toHaveAttribute("data-atual");
  });

  it("estante_NoPerfil_PerfilDestacado", () => {
    // Arrange
    navegacao.caminho = "/perfil";
    desenharEstante();

    // Act
    const destaque = screen.getByRole("link", { name: "Seu perfil" }).closest(".destaque-do-perfil");

    // Assert
    expect(destaque).toHaveAttribute("data-atual", "true");
  });
});
