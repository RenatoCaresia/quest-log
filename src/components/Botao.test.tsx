import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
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

  it("botao_ComTipoSubmit_TemTipoSubmit", () => {
    // Arrange
    render(<Botao type="submit">Entrar</Botao>);

    // Act
    const botao = screen.getByRole("button", { name: "Entrar" });

    // Assert
    expect(botao).toHaveAttribute("type", "submit");
  });

  it("botao_AoClicar_ChamaAAcao", async () => {
    // Arrange
    const acao = vi.fn();
    const pessoa = userEvent.setup();
    render(<Botao onClick={acao}>Concluir</Botao>);

    // Act
    await pessoa.click(screen.getByRole("button", { name: "Concluir" }));

    // Assert
    expect(acao).toHaveBeenCalledTimes(1);
  });
});
