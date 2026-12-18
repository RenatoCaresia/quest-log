import { describe, expect, it } from "vitest";
import { mesesDoPrazo } from "./calendario";

// Em São Paulo ainda é 10 de dezembro. Em UTC já é dia 11.
const RELOGIO = { agora: new Date("2026-12-11T01:00:00Z"), fuso: "America/Sao_Paulo" };

describe("mesesDoPrazo", () => {
  it("mesesDoPrazo_HojeNoFusoDaConta_OfereceOsNoventaDiasNaViradaDoAno", () => {
    // Arrange
    const datas = ["2026-12-09", "2026-12-10", "2026-12-11", "2026-12-31", "2027-01-01", "2027-01-08", "2027-03-08", "2027-03-09", "2027-03-10"];

    // Act
    const dias = mesesDoPrazo(RELOGIO).flatMap((mes) => mes.dias);
    const prazos = datas.map((data) => dias.find((dia) => dia.data === data)?.prazo);

    // Assert
    expect(prazos).toEqual([null, 1, 2, 22, 23, 30, 89, 90, null]);
  });
});
