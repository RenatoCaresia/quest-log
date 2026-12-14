import { describe, expect, it } from "vitest";
import { conquistaDoCard, estrelasDoCard } from "./card";

// "A conquista que a conclusão desbloqueou entra no card" em docs/features/ql-09-compartilhar.feature.
describe("conquistaDoCard", () => {
  it("conquistaDoCard_MaratonistaECinefilo_AUltimaNaOrdemDasRegras", () => {
    // Arrange
    const desbloqueadas = ["cinefilo-1", "maratonista"] as const;

    // Act
    const conquista = conquistaDoCard(desbloqueadas);

    // Assert
    expect(conquista).toBe("cinefilo-1");
  });

  it.each([
    [[], null],
    [["primeiro-passo"], "primeiro-passo"],
    [["desapego"], "desapego"],
    [["desapego", "primeiro-passo"], "desapego"],
    [["primeiro-passo", "multiverso", "zerador-1"], "multiverso"],
  ] as const)("conquistaDoCard_%j_AUltimaNaOrdemOuNenhuma", (desbloqueadas, esperada) => {
    // Act
    const conquista = conquistaDoCard(desbloqueadas);

    // Assert
    expect(conquista).toBe(esperada);
  });
});

// "As estrelas da nota" em docs/features/ql-09-compartilhar.feature.
describe("estrelasDoCard", () => {
  it("estrelasDoCard_Nota9_QuatroEstrelasEMeia", () => {
    // Act
    const estrelas = estrelasDoCard(9);

    // Assert
    expect(estrelas).toEqual({ cheias: 4, meia: true, apagadas: 0 });
  });
});
