import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { icones, type NomeDoIcone } from "@/lib/icones";
import { Icone } from "./Icone";

const NOMES = Object.keys(icones) as NomeDoIcone[];

// Regra dos ícones em docs/identidade-visual.md, "Elementos de jogo": traço de 2,75 desde 04/12/2026.
describe("Icone", () => {
  it.each(NOMES)("icone_%s_UsaOTracoDe2Virgula75", (nome) => {
    // Arrange
    const { container } = render(<Icone nome={nome} />);

    // Act
    const desenho = container.querySelector("svg");

    // Assert
    expect(desenho).toHaveAttribute("stroke-width", "2.75");
  });

  it("icone_SemTamanho_Tem20Px", () => {
    // Arrange
    const { container } = render(<Icone nome="inicio" />);

    // Act
    const desenho = container.querySelector("svg");

    // Assert
    expect(desenho).toHaveAttribute("width", "20");
    expect(desenho).toHaveAttribute("height", "20");
  });

  it("icone_Sempre_FicaEscondidoDoLeitorDeTela", () => {
    // Arrange
    const { container } = render(<Icone nome="busca" />);

    // Act
    const desenho = container.querySelector("svg");

    // Assert
    expect(desenho).toHaveAttribute("aria-hidden", "true");
  });
});
