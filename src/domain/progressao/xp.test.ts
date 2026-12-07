import { describe, expect, it } from "vitest";
import { xpDeConcluir } from "./xp";

// Critérios em docs/features/ql-05-xp-e-niveis.feature.
describe("xpDeConcluir", () => {
  it("xpDeConcluir_Filme_500", () => {
    // Act
    const xp = xpDeConcluir("filme");

    // Assert
    expect(xp).toBe(500);
  });
});
