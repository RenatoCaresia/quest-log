import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GradeDeCapas } from "./GradeDeCapas";

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));
import { BUSCA_DUNA } from "./resultados-de-teste";

const toque = { pointerType: "touch", pointerId: 1 };

/** O jsdom não calcula posições: cada capa "fica" numa faixa de 100 px na horizontal. */
function capasEmFaixasDe100px() {
  const itens = screen.getByRole("list").querySelectorAll("li");
  Object.defineProperty(document, "elementFromPoint", {
    configurable: true,
    value: vi.fn((x: number) => itens[Math.floor(x / 100)] ?? null),
  });
}

const destacadas = () =>
  screen
    .getAllByRole("button")
    .filter((capa) => capa.getAttribute("aria-pressed") === "true")
    .map((capa) => capa.getAttribute("aria-label"));

// Critérios em docs/features/ql-02-busca.feature ("no celular, os resultados são uma grade").
describe("GradeDeCapas", () => {
  afterEach(() => {
    Reflect.deleteProperty(document, "elementFromPoint");
  });

  it("gradeDeCapas_TocaNumaCapa_SoElaFicaEmDestaque", async () => {
    // Arrange
    render(<GradeDeCapas resultados={BUSCA_DUNA.resultados} statusDe={() => null} aoAdicionar={vi.fn()} />);

    // Act
    await userEvent.click(screen.getByRole("button", { name: /^Duna: A Profecia/ }));

    // Assert
    expect(destacadas()).toEqual(["Duna: A Profecia, série, 2024, sem nota"]);
  });

  it("gradeDeCapas_SeguraEPassaODedo_DestacaACapaEmbaixoDoDedo", async () => {
    // Arrange
    render(<GradeDeCapas resultados={BUSCA_DUNA.resultados} statusDe={() => null} aoAdicionar={vi.fn()} />);
    capasEmFaixasDe100px();
    const grade = screen.getByRole("list");

    // Act: segura na primeira capa e, depois do tempo de segurar, passa para a terceira
    fireEvent.pointerDown(grade, { ...toque, clientX: 50, clientY: 50 });
    await act(() => new Promise((pronto) => setTimeout(pronto, 260)));
    fireEvent.pointerMove(grade, { ...toque, clientX: 250, clientY: 50 });
    const folheando = grade.hasAttribute("data-folheando");
    fireEvent.pointerUp(grade, { ...toque, clientX: 250, clientY: 50 });
    // O navegador dispara um clique onde o dedo saiu: ele não pode mudar o destaque.
    fireEvent.click(screen.getByRole("button", { name: /^Duna: A Profecia/ }));

    // Assert
    expect({ folheando, destacadas: destacadas() }).toEqual({
      folheando: true,
      destacadas: ["Duna, livro, Frank Herbert · 1965, nota 4,3 de 5"],
    });
  });

  it("gradeDeCapas_ArrastaSemSegurar_NaoFolheia", async () => {
    // Arrange
    render(<GradeDeCapas resultados={BUSCA_DUNA.resultados} statusDe={() => null} aoAdicionar={vi.fn()} />);
    capasEmFaixasDe100px();
    const grade = screen.getByRole("list");

    // Act: o dedo já sai andando, como quem rola a tela
    fireEvent.pointerDown(grade, { ...toque, clientX: 50, clientY: 50 });
    fireEvent.pointerMove(grade, { ...toque, clientX: 50, clientY: 120 });
    await act(() => new Promise((pronto) => setTimeout(pronto, 260)));

    // Assert
    expect({ folheando: grade.hasAttribute("data-folheando"), destacadas: destacadas() }).toEqual({
      folheando: false,
      destacadas: [],
    });
  });
});
