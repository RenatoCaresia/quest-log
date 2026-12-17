import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Bloco, Esqueleto } from "./Esqueleto";

// O carregamento padrão de todas as telas (docs/principios-de-design.md, "Regras de UX").
describe("Esqueleto", () => {
  it("esqueleto_Sempre_OLeitorDeTelaOuveOTextoENaoOsBlocos", () => {
    // Arrange
    render(
      <Esqueleto>
        <Bloco altura={20} />
      </Esqueleto>,
    );

    // Act
    const bloco = document.querySelector(".bloco-do-esqueleto");

    // Assert
    expect(screen.getByText("Rebobinando a fita…")).toBeInTheDocument();
    expect(bloco?.closest("[aria-hidden=true]")).not.toBeNull();
  });

  it("bloco_ComMedida_GuardaOLugarDoQueVaiChegar", () => {
    // Arrange
    render(<Bloco largura={140} altura={20} />);

    // Act
    const bloco = document.querySelector(".bloco-do-esqueleto");

    // Assert
    expect(bloco).toHaveStyle({ width: "140px", height: "20px" });
  });
});
