import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { PedirBusca } from "@/lib/busca/espera";
import { CampoDaEstante } from "./CampoDaEstante";
import { BUSCA_COM_12, BUSCA_DUNA } from "./resultados-de-teste";

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

async function buscar(resposta: RespostaDaBusca) {
  render(<CampoDaEstante atual={false} pedir={vi.fn<PedirBusca>().mockResolvedValue(resposta)} />);
  const campo = screen.getByRole("combobox", { name: "Buscar filme, série, jogo ou livro" });
  await userEvent.type(campo, "duna");
  const prateleira = screen.getByRole("dialog", { name: "Resultados da busca" });
  await within(prateleira).findByRole("list", { name: "Fitas encontradas" });
  return { campo, prateleira };
}

// Critérios em docs/features/ql-02-busca.feature ("no computador, os resultados descem da barra").
describe("CampoDaEstante", () => {
  it("campoDaEstante_MaisDe8Resultados_8CapasEVerTodas", async () => {
    // Arrange e Act
    const { prateleira } = await buscar(BUSCA_COM_12);

    // Assert
    const capas = within(prateleira).getAllByRole("button", { name: /^Filme \d+/ });
    const verTodas = within(prateleira).getByRole("link", { name: "Ver todas as 12 →" });
    expect({ capas: capas.length, verTodas: verTodas.getAttribute("href") }).toEqual({
      capas: 8,
      verTodas: "/busca?q=duna",
    });
  });

  it("campoDaEstante_SoComOTeclado_SetasAndamEEscFecha", async () => {
    // Arrange
    const { campo } = await buscar(BUSCA_DUNA);

    // Act
    await userEvent.keyboard("{ArrowDown}");
    const primeira = document.activeElement?.getAttribute("aria-label");
    await userEvent.keyboard("{ArrowRight}");
    const segunda = document.activeElement?.getAttribute("aria-label");
    await userEvent.keyboard("{Escape}");

    // Assert
    expect({
      primeira,
      segunda,
      fechou: screen.queryByRole("dialog") === null,
      focoNoCampo: document.activeElement === campo,
    }).toEqual({
      primeira: "Duna, filme, 2021, nota 3,9 de 5",
      segunda: "Duna: A Profecia, série, 2024, sem nota",
      fechou: true,
      focoNoCampo: true,
    });
  });

  it("campoDaEstante_Aberta_ComboboxDizQueEstaAberta", async () => {
    // Arrange e Act
    const { campo } = await buscar(BUSCA_DUNA);

    // Assert
    expect(campo).toHaveAttribute("aria-expanded", "true");
  });
});
