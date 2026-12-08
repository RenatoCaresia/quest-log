import { describe, expect, it } from "vitest";
import { notaNaPosicao, numeroDaNota } from "./nota-na-tela";

// Critérios em docs/features/ql-04-concluir-e-avaliar.feature.
describe("numeroDaNota", () => {
  it.each([
    [1, "0,5"],
    [8, "4"],
    [9, "4,5"],
    [10, "5"],
  ])("numeroDaNota_%i_%s", (nota, esperado) => {
    // Act
    const numero = numeroDaNota(nota);

    // Assert
    expect(numero).toBe(esperado);
  });
});

// A faixa tem 240 px: cada metade de estrela tem 24 px.
describe("notaNaPosicao", () => {
  it.each([
    ["AntesDaFaixa_MeiaEstrela", -10, 1],
    ["NoComeco_MeiaEstrela", 0, 1],
    ["FimDaPrimeiraMetade_MeiaEstrela", 24, 1],
    ["ComecoDaSegundaMetade_UmaEstrela", 25, 2],
    ["MetadeDaQuintaEstrela_QuatroEMeia", 210, 9],
    ["UmAntesDaUltimaMetade_QuatroEMeia", 216, 9],
    ["ComecoDaUltimaMetade_Cinco", 217, 10],
    ["NoFim_Cinco", 240, 10],
    ["DepoisDaFaixa_Cinco", 300, 10],
  ])("notaNaPosicao_%s", (_cenario, x, esperado) => {
    // Act
    const nota = notaNaPosicao(x, 240);

    // Assert
    expect(nota).toBe(esperado);
  });
});
