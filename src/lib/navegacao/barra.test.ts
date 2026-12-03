import { describe, expect, it } from "vitest";
import { telaDaRota } from "./barra";

describe("telaDaRota", () => {
  it("telaDaRota_Inicio_FitaDoInicio", () => {
    // Arrange
    const caminho = "/inicio";

    // Act
    const tela = telaDaRota(caminho);

    // Assert
    expect(tela).toBe("inicio");
  });

  it("telaDaRota_Backlog_FitaDoBacklog", () => {
    // Arrange
    const caminho = "/backlog";

    // Act
    const tela = telaDaRota(caminho);

    // Assert
    expect(tela).toBe("backlog");
  });
});
