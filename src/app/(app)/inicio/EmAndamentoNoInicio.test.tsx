import { render, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ItemDoBacklog } from "@/lib/backlog/lista";
import { EmAndamentoNoInicio } from "./EmAndamentoNoInicio";

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

const base = { tituloOriginal: null, ano: null, autoria: null, capa: null, status: "em_andamento", adicionadoEm: "2026-10-01T15:00:00Z", nota: null, favorito: false } as const;

const ITENS: ItemDoBacklog[] = [
  { ...base, id: "tmdb-serie-1", midia: "serie", titulo: "Ruptura", statusDesde: "2026-11-12T15:00:00Z", dataDoStatus: null, progresso: { midia: "serie", onde: { temporada: 1, episodio: 3 }, episodios: [9, 10] } },
  { ...base, id: "ol-1", midia: "livro", titulo: "Duna", capa: "https://capas.exemplo/duna.jpg", statusDesde: "2026-11-20T15:00:00Z", dataDoStatus: null, progresso: { midia: "livro", pagina: 120, totalDePaginas: 605 } },
  { ...base, id: "rawg-1", midia: "jogo", titulo: "Hollow Knight", statusDesde: "2026-10-03T15:00:00Z", dataDoStatus: null, progresso: null },
  { ...base, id: "tmdb-serie-2", midia: "serie", titulo: "Severance", statusDesde: "2026-10-03T15:00:00Z", dataDoStatus: null, progresso: { midia: "serie", onde: { temporada: 1, episodio: 3 }, episodios: [9, 10] } },
];

afterEach(() => window.history.replaceState(null, "", "/"));

// Critérios em docs/features/ql-08-inicio-e-perfil.feature.
describe("EmAndamentoNoInicio", () => {
  it("emAndamentoNoInicio_QuatroItens_UmCardPorItemNaOrdemQueChegaram", () => {
    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert: a ordem vem do servidor; o primeiro com o último visto, os outros sem
    const secao = screen.getByRole("region", { name: "Em andamento" });
    const links = within(within(secao).getByRole("list")).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Ruptura, Série, Próximo: T1 E4, Último visto: T1 E3",
      "Duna, Livro, Página 120 de 605",
      "Hollow Knight, Jogo, Jogando",
      "Severance, Série, Próximo: T1 E4",
    ]);
  });

  it("emAndamentoNoInicio_Primeiro_EmDestaqueComOUltimoVistoEABarra", () => {
    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert
    const cards = screen.getAllByRole("listitem");
    expect(cards[0]).toHaveAttribute("data-destaque");
    expect(cards[0]).toHaveTextContent("SérieRupturaPróximo · T1 E4Último visto · T1 E3");
    expect(cards[0].querySelector(".barra-do-inicio > span")).toHaveStyle({ width: "15%" });
    expect(cards[3]).not.toHaveAttribute("data-destaque");
    expect(cards[3]).toHaveTextContent("SérieSeverancePróximo · T1 E4");
    expect(cards[3]).not.toHaveTextContent("Último visto");
  });

  it("emAndamentoNoInicio_JogoSemCapa_OStatusOIconeDaMidiaESemBarra", () => {
    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert
    const card = screen.getAllByRole("listitem")[2];
    expect(card).toHaveTextContent("JogoHollow KnightJogando");
    expect(card.querySelector(".barra-do-inicio")).toBeNull();
    expect(card.querySelector(".capa-do-inicio img")).toBeNull();
    expect(card.querySelector(".capa-do-inicio svg")).not.toBeNull();
  });

  it("emAndamentoNoInicio_ComCapa_ACapaRealSemLombada", () => {
    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert
    const card = screen.getAllByRole("listitem")[1];
    expect(card.querySelector(".capa-do-inicio img")).toHaveAttribute("src", "https://capas.exemplo/duna.jpg");
    expect(card.querySelector(".capa-vhs")).toBeNull();
  });

  it("emAndamentoNoInicio_Card_AbreAFichaVindoDoInicio", () => {
    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert
    expect(screen.getByRole("link", { name: /^Ruptura/ })).toHaveAttribute("href", "/backlog/tmdb-serie-1?de=inicio");
  });

  it("emAndamentoNoInicio_VerBacklog_LevaAoBacklogEmAndamento", () => {
    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert
    expect(screen.getByRole("link", { name: "Ver backlog" })).toHaveAttribute("href", "/backlog?status=em_andamento");
  });

  it("emAndamentoNoInicio_Cards_NenhumBotaoDeConcluir", () => {
    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert: concluir é só pela ficha, com confirmação
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("emAndamentoNoInicio_VoltaDaFichaComAncora_OFocoVoltaAoCardEAAncoraSai", () => {
    // Arrange
    window.history.replaceState(null, "", "/inicio#card-ol-1");

    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert
    expect(screen.getByRole("link", { name: /^Duna/ })).toHaveFocus();
    expect(window.location.hash).toBe("");
  });

  it("emAndamentoNoInicio_SemAncora_OFocoNaoMuda", () => {
    // Act
    render(<EmAndamentoNoInicio itens={ITENS} />);

    // Assert
    expect(document.body).toHaveFocus();
  });
});
