import { render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { ListaDoBacklog } from "./ListaDoBacklog";

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

const ITENS: ItemDoBacklog[] = [
  { id: "ol-OL893415W", midia: "livro", titulo: "Duna", tituloOriginal: "Dune", ano: 1965, autoria: "Frank Herbert", capa: null, status: "em_andamento", adicionadoEm: "2026-12-04T02:00:00Z", statusDesde: "2026-12-04T02:00:00Z", nota: null, favorito: false },
  { id: "tmdb-filme-438631", midia: "filme", titulo: "Duna", tituloOriginal: "Dune", ano: 2021, autoria: null, capa: null, status: "quero", adicionadoEm: "2026-12-04T01:00:00Z", statusDesde: "2026-12-04T01:00:00Z", nota: null, favorito: false },
];

// Critérios em docs/features/ql-03-adicionar.feature ("o que eu adicionei aparece na minha lista").
describe("ListaDoBacklog", () => {
  it("listaDoBacklog_DoisItens_CadaUmComMidiaEStatusNaOrdemQueChegaram", () => {
    // Act
    render(<ListaDoBacklog itens={ITENS} />);

    // Assert: a ordem vem do banco, do mais recente para o mais antigo
    const itens = within(screen.getByRole("list", { name: "Seu backlog" })).getAllByRole("listitem");
    expect(itens.map((item) => item.querySelector(".sr-only")?.textContent)).toEqual([
      "Duna, livro, Frank Herbert · 1965, Lendo",
      "Duna, filme, 2021, Quero",
    ]);
  });

  it("listaDoBacklog_Vazia_ConvidaABuscar", () => {
    // Act
    render(<ListaDoBacklog itens={[]} />);

    // Assert
    expect(screen.getByText("Prateleira vazia")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ir para a Busca" })).toHaveAttribute("href", "/busca");
  });

  it("listaDoBacklog_ComESemAno_MostraAMidiaEOAnoAoLadoDoSimbolo", () => {
    // Arrange: um item sem ano mostra só a mídia, sem o "·" sobrando
    const semAno = { ...ITENS[1], id: "tmdb-filme-1", ano: null };

    // Act
    render(<ListaDoBacklog itens={[ITENS[0], semAno]} />);

    // Assert
    const metas = Array.from(document.querySelectorAll(".item-do-backlog-meta")).map((meta) => meta.textContent);
    expect(metas).toEqual(["Livro · 1965", "Filme"]);
  });

  it("listaDoBacklog_Capa_SemAFitaSaindoPorCima", () => {
    // Act
    render(<ListaDoBacklog itens={ITENS} />);

    // Assert: desde 04/12/2026 a capa só se mexe; nada sai do estojo
    expect(document.querySelectorAll(".capa-vhs-estojo")).toHaveLength(2);
    expect(document.querySelector(".capa-vhs-fita")).toBeNull();
  });
});
