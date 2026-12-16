import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Raridade } from "@/domain/conquistas/descobertas";
import type { ConquistaNaTela } from "@/lib/conquistas/tela";
import { Colecao } from "./Colecao";

// O endereço de verdade do jsdom: o replaceState muda, e o próximo desenho lê de novo.
vi.mock("next/navigation", () => ({ useSearchParams: () => new URLSearchParams(window.location.search) }));

// Inventadas, e já na ordem da coleção.
const conquista = (nome: string, raridade: Raridade, data: string): ConquistaNaTela => ({ id: nome, nome, raridade, data, xp: "+500 XP", frase: "", obras: [] });
const QUATRO = [
  conquista("Luz Acesa", "incomum", "12 de agosto"),
  conquista("O Último Farol", "lendaria", "5 de junho"),
  conquista("Dois Faróis", "incomum", "3 de março"),
  conquista("Três Portas", "rara", "1º de fevereiro"),
];

function abrirEm(endereco: string) {
  window.history.replaceState(null, "", endereco);
  return render(<Colecao conquistas={QUATRO} />);
}

afterEach(() => window.history.replaceState(null, "", "/"));

const nomes = () => [...document.querySelectorAll(".cartao-da-conquista-textos")].map((cartao) => cartao.firstElementChild?.textContent?.trim());
const filtro = (nome: RegExp) => within(screen.getByRole("group", { name: "Filtrar por raridade" })).getByRole("button", { name: nome });

// Os cenários "A coleção" e "Filtrar por raridade" de docs/features/ql-06-conquistas.feature.
describe("Colecao", () => {
  it("colecao_SemFiltro_AsQuatroNaOrdemComAQuantidade", () => {
    // Act
    abrirEm("/perfil/conquistas");

    // Assert
    expect(nomes()).toEqual(["Luz Acesa", "O Último Farol", "Dois Faróis", "Três Portas"]);
    expect(screen.getByRole("status")).toHaveTextContent("4 descobertas");
    expect(screen.queryByRole("button", { name: "Mostrar todas" })).not.toBeInTheDocument();
  });

  it("colecao_AbertaEmIncomum_SoAsDuas", () => {
    // Act
    abrirEm("/perfil/conquistas?raridade=incomum");

    // Assert
    expect(nomes()).toEqual(["Luz Acesa", "Dois Faróis"]);
    expect(screen.getByRole("status")).toHaveTextContent("2 Incomuns");
    expect(filtro(/Incomum/)).toHaveAttribute("aria-pressed", "true");
  });

  it("colecao_TocaEmLendaria_FiltraEGuardaNoEndereco", async () => {
    // Arrange
    const { rerender } = abrirEm("/perfil/conquistas");

    // Act
    await userEvent.click(filtro(/Lendária/));
    rerender(<Colecao conquistas={QUATRO} />);

    // Assert
    expect(window.location.search).toBe("?raridade=lendaria");
    expect(nomes()).toEqual(["O Último Farol"]);
  });

  it("colecao_TocaDeNovoNaEscolhida_VoltaATodas", async () => {
    // Arrange
    const { rerender } = abrirEm("/perfil/conquistas?raridade=incomum");

    // Act
    await userEvent.click(filtro(/Incomum/));
    rerender(<Colecao conquistas={[...QUATRO]} />);

    // Assert
    expect(window.location.search).toBe("");
    expect(nomes()).toHaveLength(4);
  });

  it("colecao_MostrarTodas_VoltaATodasComOFocoNoFiltro", async () => {
    // Arrange
    const { rerender } = abrirEm("/perfil/conquistas?raridade=rara");

    // Act
    await userEvent.click(screen.getByRole("button", { name: "Mostrar todas" }));
    rerender(<Colecao conquistas={[...QUATRO]} />);

    // Assert: o botão sai da tela, e o foco não se perde
    expect(nomes()).toHaveLength(4);
    expect(screen.queryByRole("button", { name: "Mostrar todas" })).not.toBeInTheDocument();
    expect(filtro(/Rara/)).toHaveFocus();
  });

  it("colecao_RaridadeSemNenhuma_DizENaoMostraLista", () => {
    // Act
    abrirEm("/perfil/conquistas?raridade=epica");

    // Assert
    expect(screen.getByRole("status")).toHaveTextContent("Nenhuma Épica descoberta até agora");
    expect(screen.queryByRole("list", { name: "Conquistas descobertas" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mostrar todas" })).toBeInTheDocument();
  });
});
