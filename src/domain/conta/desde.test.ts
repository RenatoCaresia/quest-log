import { describe, expect, it } from "vitest";
import { desdeQuando } from "./desde";

// Regras em docs/features/ql-13-perfil.feature, "o dia em que entrei é o do fuso da minha conta".

describe("desdeQuando", () => {
  const relogio = { agora: new Date("2026-12-21T21:10:00-03:00"), fuso: "America/Sao_Paulo" };

  it.each([
    ["um segundo antes da meia-noite em São Paulo", "2024-03-03T02:59:59Z", "2 de março de 2024"],
    ["meia-noite em São Paulo", "2024-03-03T03:00:00Z", "3 de março de 2024"],
    ["neste ano, com o ano também", "2026-03-01T15:00:00Z", "1º de março de 2026"],
    ["ontem, no último segundo", "2026-12-21T02:59:59Z", "20 de dezembro de 2026"],
    ["hoje, no primeiro segundo", "2026-12-21T03:00:00Z", "hoje"],
    ["agora", "2026-12-22T00:10:00Z", "hoje"],
  ])("desdeQuando_%s", (_caso, criadaEm, esperado) => {
    // Act
    const texto = desdeQuando(new Date(criadaEm), relogio);

    // Assert
    expect(texto).toBe(esperado);
  });
});
