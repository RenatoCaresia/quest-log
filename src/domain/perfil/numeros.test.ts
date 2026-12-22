import { describe, expect, it } from "vitest";
import { anosDaConta, mediaDasNotas, progressoDesdeSempre } from "./numeros";

/** n notas de 3,5 estrelas (7) e m de 4 estrelas (8), como o banco guarda. */
const notas = (n: number, m: number) => [...Array<number>(n).fill(7), ...Array<number>(m).fill(8)];

describe("mediaDasNotas", () => {
  // Os exemplos do Gherkin ("Desde sempre") e os valores-limite do arredondamento:
  // com 50 notas, 3,74 fica 3,7, e a metade exata (3,75) e um acima (3,76) sobem para 3,8.
  it.each([
    ["4, 4,5 e 3", 3.8, [8, 9, 6]],
    ["5", 5, [10]],
    ["3,5 e 4", 3.8, [7, 8]],
    ["meia estrela", 0.5, [1]],
    ["média 3,74", 3.7, notas(26, 24)],
    ["média 3,75", 3.8, notas(25, 25)],
    ["média 3,76", 3.8, notas(24, 26)],
  ])("mediaDasNotas_Notas %s_Media%s", (_, esperada, dadas) => {
    // Arrange
    const guardadas = dadas;

    // Act
    const media = mediaDasNotas(guardadas);

    // Assert
    expect(media).toBe(esperada);
  });

  it("mediaDasNotas_NenhumaNota_Null", () => {
    // Arrange
    const guardadas: number[] = [];

    // Act
    const media = mediaDasNotas(guardadas);

    // Assert: a tela mostra "sem nota"
    expect(media).toBeNull();
  });
});

const SP = "America/Sao_Paulo";
/** 14 de dezembro de 2026, no meio da tarde em São Paulo. */
const HOJE = { agora: new Date("2026-12-14T18:00:00Z"), fuso: SP };

describe("anosDaConta", () => {
  // Valores-limite da virada do ano em São Paulo (UTC−3), e uma conta de dois anos atrás.
  it.each([
    ["2026-01-01T02:59:59Z", [2025, 2026]],
    ["2026-01-01T03:00:00Z", [2026]],
    ["2026-01-01T03:00:01Z", [2026]],
    ["2024-07-01T12:00:00Z", [2024, 2025, 2026]],
    ["2026-12-14T17:59:59Z", [2026]],
    // O relógio do servidor uns segundos atrás do Supabase na virada do ano: o ano de hoje fica.
    ["2027-01-01T03:00:05Z", [2026]],
  ])("anosDaConta_CriadaEm%s_Anos%j", (criadaEm, esperados) => {
    // Arrange
    const criada = new Date(criadaEm);

    // Act
    const anos = anosDaConta(criada, HOJE);

    // Assert
    expect(anos).toEqual(esperados);
  });
});

describe("progressoDesdeSempre", () => {
  it("progressoDesdeSempre_DoisAnos_SomaOsAnos", () => {
    // Arrange: o cenário "As páginas lidas e os episódios vistos"
    const porAno = [
      { paginas: 570, episodios: 56 },
      { paginas: 1830, episodios: 64 },
    ];

    // Act
    const desdeSempre = progressoDesdeSempre(porAno);

    // Assert
    expect(desdeSempre).toEqual({ paginas: 2400, episodios: 120 });
  });

  it("progressoDesdeSempre_NenhumAno_Zero", () => {
    // Arrange
    const porAno: { paginas: number; episodios: number }[] = [];

    // Act
    const desdeSempre = progressoDesdeSempre(porAno);

    // Assert
    expect(desdeSempre).toEqual({ paginas: 0, episodios: 0 });
  });
});
