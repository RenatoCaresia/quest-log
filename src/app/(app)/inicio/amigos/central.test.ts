import { describe, expect, it } from "vitest";
import { agrupar, tempo } from "./central";

describe("Notificações", () => {
  it.each([
    ["2026-12-22T03:00:00Z", "Hoje"],
    ["2026-12-22T02:59:59Z", "Ontem"],
    ["2026-12-21T03:00:00Z", "Ontem"],
    ["2026-12-21T02:59:59Z", "Anteriores"],
  ])("agrupar_NoFusoDaConta_%s_%s", (instante, grupo) => {
    // Arrange
    const dia = agrupar("2026-12-22T03:01:00Z", "America/Sao_Paulo");
    // Act e Assert
    expect(dia(instante)).toBe(grupo);
  });

  it.each([
    [0, "agora"], [59, "agora"], [60, "há 1 min"], [61, "há 1 min"], [3599, "há 59 min"],
    [3600, "há 1 h"], [3601, "há 1 h"], [86399, "há 23 h"], [86400, "há 1 d"], [86401, "há 1 d"],
  ])("tempo_DepoisDe%sSegundos_%s", (segundos, rotulo) => {
    // Arrange
    const agora = "2026-12-22T03:01:00Z";
    const instante = new Date(Date.parse(agora) - segundos * 1000).toISOString();
    // Act e Assert
    expect(tempo(instante, agora)).toBe(rotulo);
  });
});
