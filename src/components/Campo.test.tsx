import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Campo } from "./Campo";

describe("Campo", () => {
  it("campo_ComRotulo_OCampoTemEsseNome", () => {
    // Arrange
    render(<Campo rotulo="E-mail" />);

    // Act
    const campo = screen.queryByRole("textbox", { name: "E-mail" });

    // Assert
    expect(campo).toBeInTheDocument();
  });

  it("campo_ComDica_ADicaDescreveOCampo", () => {
    // Arrange
    render(<Campo rotulo="Nome de exibição" dica="Aparece no seu perfil e no story." />);

    // Act
    const campo = screen.getByRole("textbox", { name: "Nome de exibição" });

    // Assert
    expect(campo).toHaveAccessibleDescription("Aparece no seu perfil e no story.");
  });

  it("campo_ComErro_AnunciaOErroComoAlerta", () => {
    // Arrange
    render(<Campo rotulo="E-mail" erro="Digite um e-mail válido." />);

    // Act
    const alerta = screen.queryByRole("alert");

    // Assert
    expect(alerta).toHaveTextContent("Digite um e-mail válido.");
  });

  it("campo_ComErro_FicaMarcadoComoInvalido", () => {
    // Arrange
    render(<Campo rotulo="E-mail" erro="Digite um e-mail válido." />);

    // Act
    const campo = screen.getByRole("textbox", { name: "E-mail" });

    // Assert
    expect(campo).toBeInvalid();
  });

  it("campo_ComDicaEErro_ODescreveComOsDois", () => {
    // Arrange
    render(
      <Campo
        rotulo="Nome de exibição"
        dica="Aparece no seu perfil e no story."
        erro="Escolha um nome."
      />,
    );

    // Act
    const campo = screen.getByRole("textbox", { name: "Nome de exibição" });

    // Assert
    expect(campo).toHaveAccessibleDescription("Aparece no seu perfil e no story. Escolha um nome.");
  });

  it("campo_ComTipoPassword_EscondeOQueEDigitado", () => {
    // Arrange
    render(<Campo rotulo="Senha" type="password" />);

    // Act
    const campo = screen.getByLabelText("Senha");

    // Assert
    expect(campo).toHaveAttribute("type", "password");
  });
});
