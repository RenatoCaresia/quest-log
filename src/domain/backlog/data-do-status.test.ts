import { describe, expect, it } from "vitest";
import { andarNosDias, dataVale, diasDoMes, mesNoAno, mudarDeMes } from "./data-do-status";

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

// O calendário de "Mudar data": um mês por vez, com o dia 1 embaixo do dia da semana dele.
describe("diasDoMes", () => {
  it.each([
    // 1º de março de 2024 foi uma sexta; 1º de fevereiro de 2026, um domingo; 1º de agosto de 2026, um sábado.
    ["2024-03", 5, 31],
    ["2024-02", 4, 29],
    ["2026-02", 0, 28],
    ["2026-08", 6, 31],
    ["1900-01", 1, 31],
  ])("diasDoMes_%s_Com%iVaziosAntesE%iDias", (mes, vazios, dias) => {
    // Act
    const casas = diasDoMes(mes);

    // Assert
    expect(casas.slice(0, vazios)).toEqual(Array(vazios).fill(null));
    expect(casas.slice(vazios, vazios + dias)).toEqual(
      Array.from({ length: dias }, (_, posicao) => `${mes}-${String(posicao + 1).padStart(2, "0")}`),
    );
    // Sempre seis semanas: a janela não muda de altura ao trocar de mês.
    expect(casas).toHaveLength(42);
    expect(casas.slice(vazios + dias).every((casa) => casa === null)).toBe(true);
  });
});

describe("mudarDeMes", () => {
  it.each([
    ["2026-12", -1, "2026-11"],
    ["2026-01", -1, "2025-12"],
    ["2025-12", 1, "2026-01"],
    ["2026-11", 1, "2026-12"],
    ["2026-12", 1, "2026-12"],
    ["1900-02", -1, "1900-01"],
    ["1900-01", -1, "1900-01"],
  ] as const)("mudarDeMes_De%sComPasso%i_VaiPara%s", (mes, passo, esperado) => {
    expect(mudarDeMes(mes, passo, HOJE)).toBe(esperado);
  });
});

describe("mesNoAno", () => {
  it.each([
    ["2026-12", 2024, "2024-12"],
    ["2024-03", 2025, "2025-03"],
    // Neste ano, só até o mês de hoje.
    ["2024-12", 2026, "2026-12"],
    ["2024-03", 1900, "1900-03"],
  ])("mesNoAno_%sEm%i_%s", (mes, ano, esperado) => {
    expect(mesNoAno(mes, ano, HOJE)).toBe(esperado);
  });

  it("mesNoAno_MesQueAindaNaoChegou_FicaNoDeHoje", () => {
    expect(mesNoAno("2025-11", 2026, "2026-05-20")).toBe("2026-05");
  });
});

describe("andarNosDias", () => {
  it.each([
    ["2026-12-17", -1, "2026-12-16"],
    ["2026-12-16", 1, "2026-12-17"],
    ["2026-12-17", 1, "2026-12-17"],
    ["2026-12-11", 7, "2026-12-11"],
    ["2026-12-10", 7, "2026-12-17"],
    ["2026-03-01", -1, "2026-02-28"],
    ["2024-03-01", -1, "2024-02-29"],
    ["2026-01-03", -7, "2025-12-27"],
    ["1900-01-01", -1, "1900-01-01"],
    ["1900-01-08", -7, "1900-01-01"],
    ["1900-01-07", -7, "1900-01-07"],
  ])("andarNosDias_De%sComPasso%i_VaiPara%s", (dia, passo, esperado) => {
    expect(andarNosDias(dia, passo, HOJE)).toBe(esperado);
  });
});
