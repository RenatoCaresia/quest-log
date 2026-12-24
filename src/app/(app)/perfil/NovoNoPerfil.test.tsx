import { render, screen } from "@testing-library/react";
import { act, Activity, StrictMode, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { marcarItens } from "@/lib/perfil/marcar-itens";
import { AvisosDosItens, NovoNoPerfil } from "./NovoNoPerfil";

vi.mock("@/lib/perfil/marcar-itens", () => ({ marcarItens: vi.fn(async () => {}) }));
beforeEach(() => {
  vi.mocked(marcarItens).mockClear();
});

// Critérios em docs/features/ql-13-perfil.feature, "ganhar um item aparece na hora" (fatia 10).
describe("NovoNoPerfil", () => {
  it("novoNoPerfil_DoisItens_UmaLinhaSoComOCaminhoEContaComoAvisado", () => {
    // Act
    render(<NovoNoPerfil itens={["fundo:sala-escura", "titulo:primeira-fila"]} />);
    // Assert
    expect(screen.getByText('Novo no seu perfil: fundo Sala escura e título "Primeira Fila"')).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Editar perfil" })).toHaveAttribute("href", "/perfil?editar=fundo");
    expect(vi.mocked(marcarItens).mock.calls).toEqual([[["fundo:sala-escura", "titulo:primeira-fila"], false]]);
  });

  it("novoNoPerfil_AindaNaoEAHora_SoContaComoAvisadoQuandoAparece", () => {
    // Arrange
    const { rerender } = render(<NovoNoPerfil itens={["avatar:fita"]} esperando />);
    expect(marcarItens).not.toHaveBeenCalled();
    // Act
    rerender(<NovoNoPerfil itens={["avatar:fita"]} />);
    // Assert
    expect(marcarItens).toHaveBeenCalledTimes(1);
  });

  it("novoNoPerfil_AMesmaListaDeNovo_NaoMarcaOutraVez", () => {
    // Arrange
    const { rerender } = render(<NovoNoPerfil itens={["avatar:fita"]} />);
    // Act
    rerender(<NovoNoPerfil itens={["avatar:fita"]} />);
    // Assert
    expect(marcarItens).toHaveBeenCalledTimes(1);
  });

  it("novoNoPerfil_SemConexaoParaMarcar_OAvisoContinua", async () => {
    // Arrange
    vi.mocked(marcarItens).mockRejectedValueOnce(new Error("sem conexão"));
    // Act
    await act(async () => void render(<NovoNoPerfil itens={["avatar:fita"]} />));
    // Assert
    expect(screen.getByText("Novo no seu perfil: avatar Fita")).toBeInTheDocument();
  });
});

describe("AvisosDosItens, no Início", () => {
  const pagina = (mode: "visible" | "hidden", avisos: ReactNode) => <Activity mode={mode}>{avisos}</Activity>;

  it.each([
    ["quem já tinha direito", { deAntes: ["avatar:fita", "moldura:carretel", "fundo:locadora", "moldura:pelicula"], novos: [] }, ["Você já ganhou 4 itens para o seu perfil"]],
    ["o que veio de um amigo", { deAntes: [], novos: ["moldura:pelicula"] }, ["Novo no seu perfil: moldura Película"]],
    ["os dois", { deAntes: ["avatar:fita"], novos: ["moldura:pelicula"] }, ["Você já ganhou 1 item para o seu perfil", "Novo no seu perfil: moldura Película"]],
    ["nada", { deAntes: [], novos: [] }, []],
  ])("avisosDosItens_%s", (_caso, avisos, textos) => {
    // Act
    render(<AvisosDosItens {...avisos} />);
    // Assert
    expect(screen.queryAllByText(/seu perfil/).map((linha) => linha.textContent)).toEqual(textos);
    expect(screen.queryAllByRole("link", { name: "Editar perfil" })).toHaveLength(textos.length);
  });

  it("avisosDosItens_SairEVoltar_OAvisoNaoApareceMais", async () => {
    // Arrange: o Next guarda a página escondida, e ela volta com o que tinha
    const avisos = <AvisosDosItens deAntes={["avatar:fita"]} novos={[]} />;
    const { rerender } = render(pagina("visible", avisos));
    expect(screen.getByText(/Você já ganhou/)).toBeVisible();
    // Act
    await act(async () => rerender(pagina("hidden", avisos)));
    await act(async () => rerender(pagina("visible", avisos)));
    // Assert
    expect(screen.queryByText(/Você já ganhou/)).not.toBeInTheDocument();
  });

  it("avisosDosItens_UmItemNovoNaVolta_ApareceSoEle", async () => {
    // Arrange
    const { rerender } = render(pagina("visible", <AvisosDosItens deAntes={["avatar:fita"]} novos={[]} />));
    // Act
    await act(async () => rerender(pagina("hidden", <AvisosDosItens deAntes={["avatar:fita"]} novos={[]} />)));
    await act(async () => rerender(pagina("visible", <AvisosDosItens deAntes={[]} novos={["moldura:pelicula"]} />)));
    // Assert
    expect(screen.queryAllByText(/seu perfil/).map((linha) => linha.textContent)).toEqual(["Novo no seu perfil: moldura Película"]);
  });

  it("avisosDosItens_NoModoEstrito_OAvisoFica", async () => {
    // Act
    await act(async () => void render(<StrictMode><AvisosDosItens deAntes={["avatar:fita"]} novos={[]} /></StrictMode>));
    // Assert
    expect(screen.getByText(/Você já ganhou/)).toBeVisible();
  });
});
