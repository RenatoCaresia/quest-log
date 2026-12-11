import { describe, expect, it } from "vitest";
import { problemaDaNovaMeta, type NovaMeta } from "./metas";

// Critérios em docs/features/ql-07-quests-e-metas.feature; regras em docs/regras-do-jogo.md.
const NENHUM_NO_ANO = { concluidosNoAno: 0 };

describe("problemaDaNovaMeta", () => {
  it("problemaDaNovaMeta_Quantidade101_Quantidade", () => {
    // Arrange
    const nova: NovaMeta = { midia: "filme", quantidade: 101, ano: 2026 };

    // Act
    const problema = problemaDaNovaMeta(nova, NENHUM_NO_ANO);

    // Assert
    expect(problema).toBe("quantidade");
  });
});
