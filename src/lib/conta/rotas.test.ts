import { describe, expect, it } from "vitest";
import { destinoDaRota } from "./rotas";

describe("destinoDaRota", () => {
  it("destinoDaRota_PaginaDoAppSemLogin_VaiParaEntrarLembrandoAPagina", () => {
    // Arrange
    const situacao = { caminho: "/backlog", logado: false };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/entrar?proximo=%2Fbacklog");
  });
});
