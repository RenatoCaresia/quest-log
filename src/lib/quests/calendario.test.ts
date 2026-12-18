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

  it.each(["2026-01-31", "2028-02-29", "2026-11-01", "2026-12-31"])("mesesDoPrazo_InicioEm%s_SemLacunasNemMudancaDeFuso", (data) => {
    // Arrange
    const relogio = { agora: new Date(`${data}T12:00:00Z`), fuso: "America/New_York" };

    // Act
    const meses = mesesDoPrazo(relogio);
    const disponiveis = new Map(meses.flatMap((mes) => mes.dias.flatMap((dia) => dia.prazo === null ? [] : [[dia.data, dia.prazo] as const])));

    // Assert
    expect(meses[0].dias.find((dia) => dia.prazo === 1)?.data).toBe(data);
    expect(meses[0].dias.some((dia) => dia.prazo === 30)).toBe(true);
    expect([...disponiveis.values()]).toEqual(Array.from({ length: 90 }, (_, i) => i + 1));
  });
});
