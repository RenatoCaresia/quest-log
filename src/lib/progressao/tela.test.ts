import { describe, expect, it } from "vitest";
import { avisoDeXp } from "./tela";

// Critérios em docs/features/ql-05-xp-e-niveis.feature ("Subir de nível ao concluir" e
// "Voltar de nível ao desmarcar"). O sinal de menos é o U+2212, e não o hífen.
describe("avisoDeXp", () => {
  it.each([
    [499, 999, "+500 XP", null],
    [500, 1000, "+500 XP", "Você chegou ao nível 2"],
    [501, 1001, "+500 XP", "Você chegou ao nível 2"],
    [2500, 3000, "+500 XP", "Você chegou ao nível 3"],
    [0, 2000, "+2.000 XP", "Você chegou ao nível 2"],
    [800, 1000, "+200 XP", "Você chegou ao nível 2"],
    [1100, 600, "−500 XP", "Você voltou ao nível 1"],
    [1700, 1000, "−700 XP", null],
    [3000, 800, "−2.200 XP", "Você voltou ao nível 1"],
  ])("avisoDeXp_De%iPara%i_%s", (antes, depois, xp, nivel) => {
    // Act
    const aviso = avisoDeXp(antes, depois);

    // Assert
    expect(aviso).toEqual({ xp, nivel });
  });

  it("avisoDeXp_XpNaoMudou_SemAviso", () => {
    // Act: trocar a nota não muda o XP
    const aviso = avisoDeXp(1200, 1200);

    // Assert
    expect(aviso).toBeNull();
  });
});
