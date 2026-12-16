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
});
