import { render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { VoltarAoBacklog } from "./VoltarAoBacklog";

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

afterEach(() => {
  window.history.replaceState(null, "", "/");
});

describe("VoltarAoBacklog", () => {
  it("voltarAoBacklog_ItemAbertoComFiltros_VoltaComOsFiltros", () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/ol-1?midia=livro&status=concluido");

    // Act
    render(<VoltarAoBacklog />);

    // Assert
    expect(screen.getByRole("link", { name: "Backlog" })).toHaveAttribute("href", "/backlog?midia=livro&status=concluido");
  });

  it("voltarAoBacklog_ComOutrosParametros_LevaSoOsFiltros", () => {
    // Arrange
    window.history.replaceState(null, "", "/backlog/ol-1?utm=x&midia=podcast&ano=2026");

    // Act
    render(<VoltarAoBacklog />);

    // Assert
    expect(screen.getByRole("link", { name: "Backlog" })).toHaveAttribute("href", "/backlog?ano=2026");
  });
});
