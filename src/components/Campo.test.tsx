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
});
