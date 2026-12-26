import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { Abas } from "./Abas";

const parametros = vi.hoisted(() => vi.fn<() => URLSearchParams>());
vi.mock("next/navigation", () => ({ useSearchParams: parametros }));

it("abas_AguardandoEndereco_NaoOfereceCadastroSemDestino", () => {
  // Arrange
  const aguardando = new Promise<void>(() => {});
  parametros.mockImplementation(() => { throw aguardando; });

  // Act
  render(<Abas atual="entrar" />);

  // Assert
  expect(screen.queryByRole("link", { name: "Criar conta" })).not.toBeInTheDocument();
});

it("abas_EnderecoDisponivel_PrimeiroLinkPreservaAObraEAEscrita", () => {
  // Arrange
  const proximo = "/obra/tmdb-filme-157336?escrever=1";
  parametros.mockReturnValue(new URLSearchParams({ proximo }));

  // Act
  render(<Abas atual="entrar" />);

  // Assert
  expect(screen.getByRole("link", { name: "Criar conta" })).toHaveAttribute(
    "href", "/criar-conta?proximo=" + encodeURIComponent(proximo),
  );
});
