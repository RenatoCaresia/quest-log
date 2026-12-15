import { fireEvent, render, screen } from "@testing-library/react";
import { Activity, StrictMode, type ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AvisoDaVolta, LembrarMudanca } from "./AvisoDaVolta";

vi.mock("next/link", () => ({
  default: ({ href, children, ...resto }: ComponentProps<"a"> & { href: string }) => (
    <a href={href} {...resto}>
      {children}
    </a>
  ),
}));

const CHAVE = "quest-log:mudou-de-status";
const MATRIX = { titulo: "Matrix", status: "concluido" };
const guardado = () => window.sessionStorage.getItem(CHAVE);
/** Deixa passar o resto da passada do React: duas visitas não acontecem na mesma. */
const umInstante = () => new Promise((pronto) => setTimeout(pronto));

/** A página do Backlog, que o Next esconde e mostra de novo com o Activity do React. */
function NaPagina({ modo }: { modo: "visible" | "hidden" }) {
  return (
    <Activity mode={modo}>
      <AvisoDaVolta />
    </Activity>
  );
}

afterEach(() => {
  window.sessionStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("LembrarMudanca", () => {
  it("LembrarMudanca_EmAndamentoParaConcluido_GuardaOTitulo", () => {
    // Arrange
    const { rerender } = render(<LembrarMudanca titulo="Matrix" status="em_andamento" />);

    // Act: o servidor confirmou a conclusão, e a ficha recebe o status novo.
    rerender(<LembrarMudanca titulo="Matrix" status="concluido" />);

    // Assert
    expect(JSON.parse(guardado()!)).toEqual(MATRIX);
  });

  it("LembrarMudanca_DeQueroParaConcluido_TambemGuarda", () => {
    // Arrange: concluir pela lista de status, sem passar por Assistindo.
    const { rerender } = render(<LembrarMudanca titulo="Matrix" status="quero" />);

    // Act
    rerender(<LembrarMudanca titulo="Matrix" status="concluido" />);

    // Assert
    expect(JSON.parse(guardado()!)).toEqual(MATRIX);
  });

  it("LembrarMudanca_FichaQueJaAbreConcluida_NaoGuarda", () => {
    // Arrange, Act: abrir a ficha de um título concluído antes não é concluir agora.
    render(<LembrarMudanca titulo="Matrix" status="concluido" />);

    // Assert
    expect(guardado()).toBeNull();
  });

  it("LembrarMudanca_OutroStatus_GuardaOStatusNovo", () => {
    // Arrange
    const { rerender } = render(<LembrarMudanca titulo="Matrix" status="quero" />);

    // Act
    rerender(<LembrarMudanca titulo="Matrix" status="em_andamento" />);

    // Assert
    expect(JSON.parse(guardado()!)).toEqual({ titulo: "Matrix", status: "em_andamento" });
  });

  it("LembrarMudanca_DesfazerAConclusaoAntesDaVolta_NaoDizQueFoiParaConcluidos", () => {
    // Arrange
    const { rerender } = render(<LembrarMudanca titulo="Matrix" status="em_andamento" />);
    rerender(<LembrarMudanca titulo="Matrix" status="concluido" />);

    // Act: "Desmarcar conclusão" volta para Assistindo.
    rerender(<LembrarMudanca titulo="Matrix" status="em_andamento" />);

    // Assert
    expect(JSON.parse(guardado()!)).toEqual({ titulo: "Matrix", status: "em_andamento" });
  });

  it("LembrarMudanca_NaoMostraNada", () => {
    // Arrange, Act
    const { container } = render(<LembrarMudanca titulo="Matrix" status="concluido" />);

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

  it("AvisoDaVolta_DepoisDeMostrar_NaoApareceDeNovo", async () => {
    // Arrange
    window.sessionStorage.setItem(CHAVE, JSON.stringify(MATRIX));
    const primeira = render(<AvisoDaVolta />);
    primeira.unmount();
    await umInstante();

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

  it("AvisoDaVolta_PaginaEscondidaQueVolta_LeASessaoDeNovo", async () => {
    // Arrange: o Next guarda a página escondida (Activity) e a mostra de novo, sem montar.
    const { rerender } = render(<NaPagina modo="visible" />);
    rerender(<NaPagina modo="hidden" />);
    await umInstante();
    window.sessionStorage.setItem(CHAVE, JSON.stringify(MATRIX));

    // Act: a volta da ficha, depois de concluir Matrix.
    rerender(<NaPagina modo="visible" />);

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Matrix foi para Concluídos");
  });

  it("AvisoDaVolta_VoltaDeNovoSemNadaNovo_OAvisoSai", async () => {
    // Arrange
    window.sessionStorage.setItem(CHAVE, JSON.stringify(MATRIX));
    const { rerender } = render(<NaPagina modo="visible" />);
    rerender(<NaPagina modo="hidden" />);
    await umInstante();

    // Act: abrir o Backlog de novo, sem outra conclusão.
    rerender(<NaPagina modo="visible" />);

    // Assert
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("AvisoDaVolta_SemTituloConcluido_ARegiaoFicaVazia", () => {
    // Arrange, Act
    render(<AvisoDaVolta />);

    // Assert: a região existe vazia, para o leitor de tela anunciar quando o aviso entra.
    expect(screen.getByRole("status")).toBeEmptyDOMElement();
  });

  it("AvisoDaVolta_ObraQueSaiuDoFiltro_DizParaOndeElaFoi", () => {
    // Arrange: aberto pelo filtro Em andamento, Matrix foi pausado
    window.history.replaceState(null, "", "/backlog?status=em_andamento");
    window.sessionStorage.setItem(CHAVE, JSON.stringify({ titulo: "Matrix", status: "pausado" }));

    // Act
    render(<AvisoDaVolta />);

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Matrix foi para Pausados");
    expect(screen.getByRole("link", { name: "Ver nos pausados" })).toHaveAttribute("href", "/backlog?status=pausado");
  });

  it("AvisoDaVolta_FecharOAviso_OAvisoSai", () => {
    // Arrange
    window.sessionStorage.setItem(CHAVE, JSON.stringify(MATRIX));
    render(<AvisoDaVolta />);

    // Act
    fireEvent.click(screen.getByRole("button", { name: "Fechar o aviso" }));

    // Assert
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
