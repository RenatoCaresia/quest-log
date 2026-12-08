import { render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { ContinueDeOndeParou } from "./ContinueDeOndeParou";

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

const base = { tituloOriginal: null, ano: null, autoria: null, capa: null, status: "em_andamento", adicionadoEm: "2026-10-01T15:00:00Z", nota: null, favorito: false } as const;

const ITENS: ItemDoBacklog[] = [
  { ...base, id: "rawg-1", midia: "jogo", titulo: "Hollow Knight", statusDesde: "2026-10-03T15:00:00Z", progresso: null },
  { ...base, id: "tmdb-serie-1", midia: "serie", titulo: "Ruptura", statusDesde: "2026-11-12T15:00:00Z", progresso: { midia: "serie", onde: { temporada: 1, episodio: 3 }, episodios: [9, 10] } },
  { ...base, id: "ol-1", midia: "livro", titulo: "Duna", statusDesde: "2026-11-20T15:00:00Z", progresso: { midia: "livro", pagina: 120, totalDePaginas: 605 } },
];

// Critérios em docs/features/ql-08-inicio-e-perfil.feature.
describe("ContinueDeOndeParou", () => {
  it("continueDeOndeParou_TresItens_UmCardPorItemNaOrdemQueChegaram", () => {
    // Act
    render(<ContinueDeOndeParou itens={ITENS} />);

    // Assert: a ordem vem do banco, do começado há mais tempo
    const secao = screen.getByRole("region", { name: "Continue de onde parou" });
    const links = within(within(secao).getByRole("list")).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      expect.stringMatching(/^Hollow Knight, Jogando · desde 3 de outubro/),
      expect.stringMatching(/^Ruptura, Último visto: T1 E3, Próximo: T1 E4, Assistindo · desde 12 de novembro/),
      expect.stringMatching(/^Duna, Página 120 de 605, Lendo · desde 20 de novembro/),
    ]);
  });

  it("continueDeOndeParou_Card_AbreAFichaVindoDoInicio", () => {
    // Act
    render(<ContinueDeOndeParou itens={ITENS} />);

    // Assert
    expect(screen.getByRole("link", { name: /^Ruptura/ })).toHaveAttribute("href", "/backlog/tmdb-serie-1?de=inicio");
  });

  it("continueDeOndeParou_Serie_MostraOndeParouOProximoEABarra", () => {
    // Act
    render(<ContinueDeOndeParou itens={ITENS} />);

    // Assert: o que se vê, com o "·" (o leitor de tela ouve o nome do link)
    const card = screen.getByRole("link", { name: /^Ruptura/ }).closest("li") as HTMLElement;
    expect(within(card).getByText("Último visto · T1 E3")).toBeInTheDocument();
    expect(within(card).getByText("Próximo · T1 E4")).toBeInTheDocument();
    expect((card.querySelector(".progresso-barra-cheia") as HTMLElement).style.width).toBe("15%");
  });

  it("continueDeOndeParou_Jogo_SoOTituloEOStatus", () => {
    // Act
    render(<ContinueDeOndeParou itens={ITENS} />);

    // Assert
    const card = screen.getByRole("link", { name: /^Hollow Knight/ }).closest("li") as HTMLElement;
    expect(card.querySelector(".card-do-inicio-onde")).toBeNull();
    expect(card.querySelector(".progresso-barra")).toBeNull();
  });

  it("continueDeOndeParou_VerBacklog_LevaAoBacklogEmAndamento", () => {
    // Act
    render(<ContinueDeOndeParou itens={ITENS} />);

    // Assert
    expect(screen.getByRole("link", { name: "Ver backlog" })).toHaveAttribute("href", "/backlog?status=em_andamento");
  });

  it("continueDeOndeParou_Cards_NenhumBotaoDeConcluir", () => {
    // Act
    render(<ContinueDeOndeParou itens={ITENS} />);

    // Assert: concluir é só pela ficha, com confirmação
    expect(screen.queryByRole("button")).toBeNull();
  });
});
