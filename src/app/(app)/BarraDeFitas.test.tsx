import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BarraDeFitas } from "./BarraDeFitas";

// A página aberta e a troca de página vêm do Next; aqui o teste decide quais são.
const navegacao = vi.hoisted(() => ({ caminho: "/inicio", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navegacao.caminho,
  useRouter: () => ({ push: navegacao.push }),
}));
vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

// Critérios em docs/features/s2-02-barra-do-app.feature.
describe("BarraDeFitas", () => {
  beforeEach(() => {
    navegacao.caminho = "/inicio";
    navegacao.push.mockClear();
  });

  it("barraDeFitas_Sempre_MostraAsCincoTelasNaOrdem", () => {
    // Arrange
    render(<BarraDeFitas />);

    // Act
    const nomes = screen.getAllByRole("link").map((link) => link.textContent);

    // Assert
    expect(nomes).toEqual(["Início", "Backlog", "Busca", "Quests", "Perfil"]);
  });

  it("barraDeFitas_NoBacklog_SoAFitaDoBacklogEhAPaginaAtual", () => {
    // Arrange
    navegacao.caminho = "/backlog";
    render(<BarraDeFitas />);

    // Act
    const atuais = screen.getAllByRole("link").filter((link) => link.getAttribute("aria-current") === "page");

    // Assert
    expect(atuais.map((link) => link.textContent)).toEqual(["Backlog"]);
  });

  it("barraDeFitas_PaginaDentroDoBacklog_FitaDoBacklogContinuaInserida", () => {
    // Arrange
    navegacao.caminho = "/backlog/duna";
    render(<BarraDeFitas />);

    // Act
    const backlog = screen.getByRole("link", { name: "Backlog" });

    // Assert
    expect(backlog).toHaveAttribute("aria-current", "page");
  });

  it("barraDeFitas_EscolherAFitaDaTelaAtual_NaoTrocaDeTela", () => {
    // Arrange
    render(<BarraDeFitas />);
    const inicio = screen.getByRole("link", { name: "Início" });

    // Act: fireEvent devolve false quando o clique foi cancelado
    const seguiu = fireEvent.click(inicio);

    // Assert
    expect(seguiu).toBe(false);
  });

  it("barraDeFitas_ArrastarAteQuestsESoltar_AbreQuests", () => {
    // Arrange: uma barra de 365 px, com 73 px por fita; Quests é a quarta (de 219 a 292 px)
    render(<BarraDeFitas />);
    const aparelho = screen.getByRole("navigation", { name: "Principal" }).firstElementChild as HTMLElement;
    vi.spyOn(aparelho, "getBoundingClientRect").mockReturnValue({ left: 0, width: 365 } as DOMRect);

    // Act
    fireEvent.pointerDown(aparelho, { clientX: 30, pointerId: 1 });
    fireEvent.pointerMove(aparelho, { clientX: 250, pointerId: 1 });
    fireEvent.pointerUp(aparelho, { clientX: 250, pointerId: 1 });

    // Assert
    expect(navegacao.push).toHaveBeenCalledWith("/quests");
  });

  it("barraDeFitas_ArrastarESoltarNaFitaAtual_ContinuaNaMesmaTela", () => {
    // Arrange
    render(<BarraDeFitas />);
    const aparelho = screen.getByRole("navigation", { name: "Principal" }).firstElementChild as HTMLElement;
    vi.spyOn(aparelho, "getBoundingClientRect").mockReturnValue({ left: 0, width: 365 } as DOMRect);

    // Act: vai até Quests e volta para o Início antes de soltar
    fireEvent.pointerDown(aparelho, { clientX: 30, pointerId: 1 });
    fireEvent.pointerMove(aparelho, { clientX: 250, pointerId: 1 });
    fireEvent.pointerMove(aparelho, { clientX: 20, pointerId: 1 });
    fireEvent.pointerUp(aparelho, { clientX: 20, pointerId: 1 });

    // Assert
    expect(navegacao.push).not.toHaveBeenCalled();
  });

  it("barraDeFitas_TecladoDepoisDeUmArrasto_AbreAFita", async () => {
    // Arrange: bug achado no teste de ponta a ponta. Depois de um arrasto, o próximo Enter
    // numa fita era cancelado, porque a trava do clique do arrasto ficava presa.
    render(<BarraDeFitas />);
    const aparelho = screen.getByRole("navigation", { name: "Principal" }).firstElementChild as HTMLElement;
    vi.spyOn(aparelho, "getBoundingClientRect").mockReturnValue({ left: 0, width: 365 } as DOMRect);
    fireEvent.pointerDown(aparelho, { clientX: 30, pointerId: 1 });
    fireEvent.pointerMove(aparelho, { clientX: 250, pointerId: 1 });
    fireEvent.pointerUp(aparelho, { clientX: 250, pointerId: 1 });
    await new Promise((pronto) => setTimeout(pronto, 0));

    // Act: o Enter do teclado vira um clique no link, sem toque antes
    const seguiu = fireEvent.click(screen.getByRole("link", { name: "Busca" }));

    // Assert
    expect(seguiu).toBe(true);
  });
});

// Os carretéis do pacote quest-log-vhs-360 (11/12/2026): só os da fita da tela atual giram.
describe("BarraDeFitas, os carretéis", () => {
  beforeEach(() => {
    navegacao.caminho = "/inicio";
  });

  /** Os carretéis que giram, pelo nome da fita e o lado. */
  const girando = (container: HTMLElement) =>
    [...container.querySelectorAll("svg.fita-carretel[data-girar]")].map(
      (svg) => `${svg.closest("a")?.textContent} ${svg.classList.contains("carretel-vhs-esquerda") ? "esquerda" : "direita"}`,
    );

  it("barraDeFitas_NoInicio_SoOsDoisCarreteisDoInicioGiram", () => {
    // Act
    const { container } = render(<BarraDeFitas />);

    // Assert: nas outras, o atributo nem existe
    expect(girando(container)).toEqual(["Início esquerda", "Início direita"]);
    expect(container.querySelectorAll("svg.fita-carretel")).toHaveLength(10);
  });

  it("barraDeFitas_DoInicioParaOBacklogEDeVolta_OsCarreteisAcompanhamAFita", () => {
    // Arrange
    const { container, rerender } = render(<BarraDeFitas />);

    // Act
    navegacao.caminho = "/backlog";
    rerender(<BarraDeFitas />);
    const noBacklog = girando(container);
    navegacao.caminho = "/inicio";
    rerender(<BarraDeFitas />);

    // Assert
    expect(noBacklog).toEqual(["Backlog esquerda", "Backlog direita"]);
    expect(girando(container)).toEqual(["Início esquerda", "Início direita"]);
  });

  it("barraDeFitas_DezCarreteis_CadaUmUsaOsPropriosGradientesERecortes", () => {
    // Act
    const { container } = render(<BarraDeFitas />);

    // Assert: nenhum id se repete, e cada url(#...) aponta para um id do próprio carretel
    const ids = [...container.querySelectorAll("[id]")].map((elemento) => elemento.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const svg of container.querySelectorAll("svg.fita-carretel")) {
      const referencias = [...svg.querySelectorAll("[fill^=\"url(\"], [clip-path]")].map((elemento) =>
        (elemento.getAttribute("fill") ?? elemento.getAttribute("clip-path"))!.slice(5, -1),
      );
      expect(referencias).toHaveLength(5);
      for (const id of referencias) expect(svg.querySelector(`[id="${id}"]`)).not.toBeNull();
    }
  });
});
