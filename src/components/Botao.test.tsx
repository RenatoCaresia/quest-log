import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Botao } from "./Botao";

describe("Botao", () => {
  it("botao_ComTexto_MostraUmBotaoComEsseNome", () => {
    // Arrange
    render(<Botao>Concluir</Botao>);

    // Act
    const botao = screen.queryByRole("button", { name: "Concluir" });

    // Assert
    expect(botao).toBeInTheDocument();
  });

  it("botao_SemTipo_TemTipoButton", () => {
    // Arrange
    render(<Botao>Concluir</Botao>);

    // Act
    const botao = screen.getByRole("button", { name: "Concluir" });

    // Assert
    expect(botao).toHaveAttribute("type", "button");
  });
});
