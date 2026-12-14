import { describe, expect, it } from "vitest";
import { conquistaDoCard } from "./card";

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
});
