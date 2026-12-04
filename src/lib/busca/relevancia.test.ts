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
});
