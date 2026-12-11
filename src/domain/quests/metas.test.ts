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

  // O Esquema "A meta precisa pedir mais do que já concluí no ano", sem nada concluído.
  it.each([
    [0, "quantidade"],
    [1, null],
    [2, null],
    [99, null],
    [100, null],
    [101, "quantidade"],
    [-1, "quantidade"],
    [2.5, "quantidade"],
  ])("problemaDaNovaMeta_Quantidade%s_%s", (quantidade, esperado) => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "filme", quantidade, ano: 2026 }, NENHUM_NO_ANO);

    // Assert
    expect(problema).toBe(esperado);
  });
});

describe("problemaDaNovaMeta, pedir mais", () => {
  it("problemaDaNovaMeta_CincoConcluidosMetaDeCinco_PedirMais", () => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "filme", quantidade: 5, ano: 2026 }, { concluidosNoAno: 5 });

    // Assert
    expect(problema).toBe("pedir-mais");
  });

  it.each([
    [5, 4, "pedir-mais"],
    [5, 5, "pedir-mais"],
    [5, 6, null],
    // A quantidade vem antes: 0 é "de 1 a 100", mesmo com nada a pedir a mais.
    [5, 0, "quantidade"],
    [100, 100, "pedir-mais"],
    [100, 101, "quantidade"],
  ])("problemaDaNovaMeta_%iConcluidosMetaDe%i_%s", (concluidosNoAno, quantidade, esperado) => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "filme", quantidade, ano: 2026 }, { concluidosNoAno });

    // Assert
    expect(problema).toBe(esperado);
  });
});

describe("problemaDaNovaMeta, uma por mídia em cada ano", () => {
  it("problemaDaNovaMeta_JaTemMetaDeLivrosEm2026_JaExiste", () => {
    // Act
    const problema = problemaDaNovaMeta({ midia: "livro", quantidade: 24, ano: 2026 }, { concluidosNoAno: 0, jaTemMeta: true });

    // Assert
    expect(problema).toBe("ja-existe");
  });

  it.each([
    ["SemMeta", false, null],
    ["ComMetaEQuantidadeErrada_JaExisteVemAntes", true, "ja-existe"],
  ] as const)("problemaDaNovaMeta_%s", (_caso, jaTemMeta, esperado) => {
    // Act
    const quantidade = jaTemMeta ? 0 : 24;
    const problema = problemaDaNovaMeta({ midia: "livro", quantidade, ano: 2026 }, { concluidosNoAno: 0, jaTemMeta });

    // Assert
    expect(problema).toBe(esperado);
  });
});
