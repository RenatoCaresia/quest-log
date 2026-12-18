import { describe, expect, it } from "vitest";
import { dataVale } from "./data-do-status";

const HOJE = "2026-12-17";

describe("dataVale", () => {
  // "Quais datas valem" (docs/features/ql-04-backlog.feature), com os valores-limite.
  it.each([
    ["1899-12-31", false],
    ["1900-01-01", true],
    ["2024-03-03", true],
    ["2026-12-16", true],
    ["2026-12-17", true],
    ["2026-12-18", false],
    // Um dia que não existe, ou um texto qualquer: quem chama a ação por fora pode mandar de tudo.
    ["2026-02-29", false],
    ["2024-02-29", true],
    ["2026-13-01", false],
    ["2026-1-1", false],
    ["2026-12-17T00:00:00Z", false],
    [" 2026-12-17", false],
    ["", false],
    ["ontem", false],
  ])("dataVale_%s_%s", (data, vale) => {
    // Act / Assert
    expect(dataVale(data, HOJE)).toBe(vale);
  });
});
