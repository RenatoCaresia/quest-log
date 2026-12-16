import { describe, expect, it } from "vitest";
import { daMaisRecente, type DescobertaNaColecao } from "./descobertas";

// Critérios em docs/features/ql-06-conquistas.feature. As descobertas são inventadas.
const descoberta = (id: string, em: string, extra: Partial<DescobertaNaColecao> = {}): DescobertaNaColecao => ({
  id,
  raridade: "incomum",
  xp: 500,
  em,
  ...extra,
});
const ids = (descobertas: readonly DescobertaNaColecao[]) => descobertas.map(({ id }) => id);

// O cenário "A coleção": da mais recente à mais antiga.
describe("daMaisRecente", () => {
  it("daMaisRecente_ForaDeOrdem_DaMaisRecenteAMaisAntiga", () => {
    // Arrange
    const descobertas = [
      descoberta("marco", "2026-03-03T15:00:00+00:00"),
      descoberta("dezembro", "2026-12-16T15:00:00+00:00"),
      descoberta("agosto", "2026-08-12T15:00:00+00:00"),
    ];

    // Act
    const ordenadas = daMaisRecente(descobertas);

    // Assert
    expect(ids(ordenadas)).toEqual(["dezembro", "agosto", "marco"]);
  });

  // Uma ação pode descobrir várias, e todas ficam com o mesmo instante. A ordem é a da cena: "a mais
  // rara conduz" e, na mesma raridade, a de maior XP.
  it.each<[string, Partial<DescobertaNaColecao>, Partial<DescobertaNaColecao>]>([
    ["ALendariaAntesDaEpica", { raridade: "lendaria", xp: 5000 }, { raridade: "epica", xp: 2500 }],
    ["AEpicaAntesDaRara", { raridade: "epica", xp: 2500 }, { raridade: "rara", xp: 1500 }],
    ["ARaraAntesDaIncomum", { raridade: "rara", xp: 1500 }, { raridade: "incomum", xp: 1000 }],
    ["NaMesmaRaridade_ADeMaiorXp", { raridade: "incomum", xp: 1000 }, { raridade: "incomum", xp: 500 }],
  ])("daMaisRecente_NoMesmoInstante_%s", (_caso, primeira, segunda) => {
    // Arrange
    const em = "2026-08-12T15:00:00+00:00";
    const descobertas = [descoberta("a-segunda", em, segunda), descoberta("b-primeira", em, primeira)];

    // Act
    const ordenadas = daMaisRecente(descobertas);

    // Assert
    expect(ids(ordenadas)).toEqual(["b-primeira", "a-segunda"]);
  });

  it("daMaisRecente_TudoIgual_SempreNaMesmaOrdem", () => {
    // Arrange
    const em = "2026-08-12T15:00:00+00:00";
    const [a, b] = [descoberta("a", em), descoberta("b", em)];

    // Act
    const ordens = [daMaisRecente([a, b]), daMaisRecente([b, a])].map(ids);

    // Assert: o banco pode devolver as duas em qualquer ordem
    expect(ordens).toEqual([["a", "b"], ["a", "b"]]);
  });
});
