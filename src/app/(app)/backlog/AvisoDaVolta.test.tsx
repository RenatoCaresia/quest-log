import { fireEvent, render, screen } from "@testing-library/react";
import { StrictMode, type ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AvisoDaVolta, LembrarConclusao } from "./AvisoDaVolta";

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

const CHAVE = "quest-log:concluido-agora";
const MATRIX = { id: "tmdb-filme-603", titulo: "Matrix" };
const guardado = () => window.sessionStorage.getItem(CHAVE);

afterEach(() => window.sessionStorage.clear());

describe("LembrarConclusao", () => {
  it("LembrarConclusao_EmAndamentoParaConcluido_GuardaOTitulo", () => {
    // Arrange
    const { rerender } = render(<LembrarConclusao {...MATRIX} status="em_andamento" />);

    // Act: o servidor confirmou a conclusão, e a ficha recebe o status novo.
    rerender(<LembrarConclusao {...MATRIX} status="concluido" />);

    // Assert
    expect(JSON.parse(guardado()!)).toEqual(MATRIX);
  });

  it("LembrarConclusao_DeQueroParaConcluido_TambemGuarda", () => {
    // Arrange: concluir pela lista de status, sem passar por Assistindo.
    const { rerender } = render(<LembrarConclusao {...MATRIX} status="quero" />);

    // Act
    rerender(<LembrarConclusao {...MATRIX} status="concluido" />);

    // Assert
    expect(JSON.parse(guardado()!)).toEqual(MATRIX);
  });

  it("LembrarConclusao_FichaQueJaAbreConcluida_NaoGuarda", () => {
    // Arrange, Act: abrir a ficha de um título concluído antes não é concluir agora.
    render(<LembrarConclusao {...MATRIX} status="concluido" />);

    // Assert
    expect(guardado()).toBeNull();
  });

  it("LembrarConclusao_OutraMudanca_NaoGuarda", () => {
    // Arrange
    const { rerender } = render(<LembrarConclusao {...MATRIX} status="quero" />);

    // Act
    rerender(<LembrarConclusao {...MATRIX} status="em_andamento" />);

    // Assert
    expect(guardado()).toBeNull();
  });

  it("LembrarConclusao_DesfazerAConclusaoAntesDaVolta_Esquece", () => {
    // Arrange
    const { rerender } = render(<LembrarConclusao {...MATRIX} status="em_andamento" />);
    rerender(<LembrarConclusao {...MATRIX} status="concluido" />);

    // Act: "Desmarcar conclusão" volta para Assistindo.
    rerender(<LembrarConclusao {...MATRIX} status="em_andamento" />);

    // Assert
    expect(guardado()).toBeNull();
  });

  it("LembrarConclusao_NaoMostraNada", () => {
    // Arrange, Act
    const { container } = render(<LembrarConclusao {...MATRIX} status="concluido" />);

    // Assert
    expect(container).toBeEmptyDOMElement();
  });
});

describe("AvisoDaVolta", () => {
  it("AvisoDaVolta_ComTituloConcluido_MostraOAvisoEOLinkDosConcluidos", () => {
    // Arrange
    window.sessionStorage.setItem(CHAVE, JSON.stringify(MATRIX));

    // Act
    render(<AvisoDaVolta />);

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Matrix foi para ConcluídosVer nos concluídos");
    expect(screen.getByRole("link", { name: "Ver nos concluídos" })).toHaveAttribute("href", "/backlog?status=concluido");
  });

  it("AvisoDaVolta_DepoisDeMostrar_NaoApareceDeNovo", () => {
    // Arrange
    window.sessionStorage.setItem(CHAVE, JSON.stringify(MATRIX));
    const primeira = render(<AvisoDaVolta />);
    primeira.unmount();

    // Act: recarregar a página ou abrir o Backlog de novo.
    render(<AvisoDaVolta />);

    // Assert
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
    expect(guardado()).toBeNull();
  });

  it("AvisoDaVolta_NoModoEstrito_MostraOAviso", () => {
    // Arrange: no desenvolvimento, o React monta duas vezes; o aviso não pode sumir.
    window.sessionStorage.setItem(CHAVE, JSON.stringify(MATRIX));

    // Act
    render(
      <StrictMode>
        <AvisoDaVolta />
      </StrictMode>,
    );

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Matrix foi para Concluídos");
  });

  it("AvisoDaVolta_SemTituloConcluido_ARegiaoFicaVazia", () => {
    // Arrange, Act
    render(<AvisoDaVolta />);

    // Assert: a região existe vazia, para o leitor de tela anunciar quando o aviso entra.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("AvisoDaVolta_TocarEmVerNosConcluidos_OAvisoSai", () => {
    // Arrange
    window.sessionStorage.setItem(CHAVE, JSON.stringify(MATRIX));
    render(<AvisoDaVolta />);

    // Act
    fireEvent.click(screen.getByRole("link", { name: "Ver nos concluídos" }));

    // Assert
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });
});
