import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BuscaDoApp, useBuscaDoApp } from "../BuscaDoApp";
import { CampoDaEstante } from "./CampoDaEstante";

const navegacao = vi.hoisted(() => ({ caminho: "/inicio", push: vi.fn() }));
vi.mock("next/navigation", () => ({
  usePathname: () => navegacao.caminho,
  useRouter: () => ({ push: navegacao.push }),
}));

function TermoDaBusca() {
  return <output aria-label="Termo da busca">{useBuscaDoApp()?.termo}</output>;
}

const tela = () => (
  <BuscaDoApp>
    <CampoDaEstante atual={navegacao.caminho === "/busca"} />
    <TermoDaBusca />
  </BuscaDoApp>
);

function desenhar(endereco = "/inicio") {
  irPara(endereco);
  const { rerender } = render(tela());
  return {
    campo: screen.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" }) as HTMLInputElement,
    navegar(novo: string) {
      irPara(novo);
      rerender(tela());
    },
  };
}

function irPara(endereco: string) {
  window.history.replaceState(null, "", endereco);
  navegacao.caminho = endereco.split("?")[0];
}

// Critérios em docs/features/ql-02-busca.feature ("no computador, a Busca é uma página").
describe("CampoDaEstante", () => {
  beforeEach(() => {
    navegacao.push.mockClear();
  });

  it("campoDaEstante_TabAteOCampo_NaoSaiDaTela", async () => {
    // Arrange
    const { campo } = desenhar();

    // Act
    await userEvent.tab();

    // Assert: só passar por ele não pode trocar de página (WCAG 3.2.1)
    expect(campo).toHaveFocus();
    expect(navegacao.push).not.toHaveBeenCalled();
  });

  it.each([
    ["clicar", (campo: HTMLElement) => userEvent.click(campo)],
    ["apertar Enter", (campo: HTMLElement) => (campo.focus(), userEvent.keyboard("{Enter}"))],
    ["digitar", (campo: HTMLElement) => (campo.focus(), userEvent.keyboard("d"))],
  ])("campoDaEstante_%s_AbreABusca", async (_nome, agir) => {
    // Arrange
    const { campo } = desenhar();

    // Act
    await agir(campo);

    // Assert
    expect(navegacao.push).toHaveBeenCalledWith("/busca");
  });

  it("campoDaEstante_EscDepoisDeAbrirNoBacklogFiltrado_VoltaComOsFiltros", async () => {
    // Arrange
    const { campo, navegar } = desenhar("/backlog?midia=livro");
    await userEvent.click(campo);
    navegar("/busca");

    // Act
    await userEvent.keyboard("{Escape}");

    // Assert
    await waitFor(() => expect(navegacao.push).toHaveBeenLastCalledWith("/backlog?midia=livro"));
  });

  it("campoDaEstante_EscComABuscaAbertaPeloEndereco_VaiParaOInicio", async () => {
    // Arrange
    const { campo } = desenhar("/busca");
    campo.focus();

    // Act
    await userEvent.keyboard("{Escape}");

    // Assert
    await waitFor(() => expect(navegacao.push).toHaveBeenLastCalledWith("/inicio"));
  });

  it("campoDaEstante_SairDaBusca_LimpaOCampo", async () => {
    // Arrange
    const { campo, navegar } = desenhar("/busca");
    await userEvent.type(campo, "duna");
    const digitado = screen.getByLabelText("Termo da busca").textContent;

    // Act
    navegar("/quests");

    // Assert
    expect({ digitado, campo: campo.value }).toEqual({ digitado: "duna", campo: "" });
  });
});
