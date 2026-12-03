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

  it("telaDaRota_PaginaDentroDoBacklog_FitaDoBacklog", () => {
    // Arrange: Gherkin, "uma página dentro do Backlog" mantém a fita do Backlog
    const caminho = "/backlog/duna";

    // Act
    const tela = telaDaRota(caminho);

    // Assert
    expect(tela).toBe("backlog");
  });

  // Tabela de decisão do Esquema "Fita inserida em cada tela", com os limites do endereço:
  // a barra no fim ("/backlog/") ainda é o Backlog, e "/backlogs" é outra página.
  it.each([
    ["/inicio", "inicio"],
    ["/backlog", "backlog"],
    ["/busca", "busca"],
    ["/quests", "quests"],
    ["/perfil", "perfil"],
    ["/backlog/", "backlog"],
    ["/backlogs", null],
    ["/", null],
    ["/entrar", null],
  ])("telaDaRota_%s_%s", (caminho, esperado) => {
    // Act
    const tela = telaDaRota(caminho);

    // Assert
    expect(tela).toBe(esperado);
  });
});
