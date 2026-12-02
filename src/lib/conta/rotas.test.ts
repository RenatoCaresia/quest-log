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

  it("destinoDaRota_ApresentacaoSemLogin_Segue", () => {
    // Arrange: a página / é pública (decisão da S1-02)
    const situacao = { caminho: "/", logado: false };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBeNull();
  });

  it("destinoDaRota_TelaDeContaComLogin_VaiParaOInicio", () => {
    // Arrange
    const situacao = { caminho: "/entrar", logado: true };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/inicio");
  });

  it("destinoDaRota_ApresentacaoComLogin_VaiParaOInicio", () => {
    // Arrange
    const situacao = { caminho: "/", logado: true };

    // Act
    const destino = destinoDaRota(situacao);

    // Assert
    expect(destino).toBe("/inicio");
  });
});
