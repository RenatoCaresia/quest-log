import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { AcoesDoBacklog } from "@/lib/backlog/na-busca";
import type { PedirBusca } from "@/lib/busca/espera";
import { CampoDaEstante } from "./CampoDaEstante";
import { BUSCA_COM_12, BUSCA_DUNA } from "./resultados-de-teste";

vi.mock("@/lib/backlog/acoes", () => ({ adicionarAoBacklog: vi.fn(), tirarDoBacklog: vi.fn() }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

function backlogDeMentira(): AcoesDoBacklog {
  return {
    adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue({ resultado: "adicionado" }),
    tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(true),
  };
}

async function buscar(resposta: RespostaDaBusca, acoes: AcoesDoBacklog = backlogDeMentira()) {
  render(<CampoDaEstante atual={false} pedir={vi.fn<PedirBusca>().mockResolvedValue(resposta)} acoes={acoes} />);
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
    const capas = within(prateleira).getAllByRole("button", { name: /^Adicionar Filme \d+/ });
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
      primeira: "Adicionar Duna (filme) ao backlog",
      segunda: "Adicionar Duna: A Profecia (série) ao backlog",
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

  it("campoDaEstante_EnterNaCapaEmFoco_Adiciona", async () => {
    // Arrange
    const acoes = backlogDeMentira();
    await buscar(BUSCA_DUNA, acoes);
    await userEvent.keyboard("{ArrowDown}");

    // Act
    await userEvent.keyboard("{Enter}");

    // Assert
    expect(acoes.adicionar).toHaveBeenCalledWith(BUSCA_DUNA.resultados[0]);
    expect(await screen.findByText("Duna entrou no backlog como Quero.")).toBeInTheDocument();
  });
});
