import { describe, expect, it } from "vitest";
import { temAVer } from "./relevancia";

describe("temAVer", () => {
  it("temAVer_PalavraNoTitulo_Aparece", () => {
    // Arrange
    const textos = ["Duna"];

    // Act
    const aparece = temAVer("duna", textos);

    // Assert
    expect(aparece).toBe(true);
  });

  it("temAVer_PalavrasSeparadasPorPontuacao_Aparece", () => {
    // Arrange: o título tem dois-pontos entre as palavras buscadas
    const textos = ["Duna: Parte Dois", "Dune: Part Two"];

    // Act
    const aparece = temAVer("duna parte dois", textos);

    // Assert
    expect(aparece).toBe(true);
  });

  it("temAVer_PalavraDeUmaLetraForaDoTitulo_Aparece", () => {
    // Arrange: o "2" de "duna 2" tem 1 letra só; o título diz "Dois"
    const textos = ["Duna: Parte Dois", "Dune: Part Two"];

    // Act
    const aparece = temAVer("duna 2", textos);

    // Assert
    expect(aparece).toBe(true);
  });
});
