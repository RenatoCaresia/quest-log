import { describe, expect, it } from "vitest";
import { problemaDaNovaQuest } from "./side-quests";

// Critérios em docs/features/ql-07-quests-e-metas.feature; regras em docs/regras-do-jogo.md.

describe("problemaDaNovaQuest", () => {
  it("problemaDaNovaQuest_OnzeFilmes_Quantidade", () => {
    // Arrange
    const nova = { midia: "filme" as const, quantidade: 11, dias: 30 };

    // Act
    const problema = problemaDaNovaQuest(nova, 0);

    // Assert
    expect(problema).toBe("quantidade");
  });
});
