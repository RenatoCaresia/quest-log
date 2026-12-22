import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { anosComConclusoes, conclusoes, noRecorte, progressoDoPeriodo, resumoDasObras, type ItemDaTrajetoria } from "./trajetoria";

// Critérios em docs/features/ql-13-perfil.feature, fatia 5.

const FUSO = "America/Sao_Paulo";

/** Um filme concluído no app ao meio-dia de 22 de dezembro de 2026, em São Paulo. */
const item = (novo: Partial<ItemDaTrajetoria> = {}): ItemDaTrajetoria => ({
  midia: "filme",
  status: "concluido",
  statusDesde: "2026-12-22T15:00:00Z",
  dataDoStatus: null,
  nota: null,
  ...novo,
});

describe("conclusoes", () => {
  it.each([
    ["SemMudarAData", null, "2026-12-22"],
    ["EmMarcoDe2024", "2024-03-03", "2024-03-03"],
    ["NoUltimoDiaDe2025", "2025-12-31", "2025-12-31"],
    ["NoPrimeiroDiaDe2026", "2026-01-01", "2026-01-01"],
  ])("conclusoes_%s_UsaODiaQueAPessoaDisse", (_, dataDoStatus, dia) => {
    // Arrange
    const itens = [item({ dataDoStatus })];

    // Act
    const [obra] = conclusoes(itens, FUSO);

    // Assert
    expect(obra.dia).toBe(dia);
  });

  it.each([
    ["As23hDe31DeDezembro", "2027-01-01T02:00:00Z", "2026-12-31"],
    ["AMeiaNoiteDe1DeJaneiro", "2027-01-01T03:00:00Z", "2027-01-01"],
  ])("conclusoes_%s_UsaODiaDoFuso", (_, statusDesde, dia) => {
    // Act
    const [obra] = conclusoes([item({ statusDesde })], FUSO);

    // Assert
    expect(obra.dia).toBe(dia);
  });

  it.each([
    ["concluido", 1],
    ["quero", 0],
    ["em_andamento", 0],
    ["pausado", 0],
    ["abandonado", 0],
  ] as const)("conclusoes_%s_Entram%i", (status, quantas) => {
    // Act
    const obras = conclusoes([item({ status })], FUSO);

    // Assert
    expect(obras).toHaveLength(quantas);
  });

  it("conclusoes_ForaDeOrdem_DaMaisRecenteParaAMaisAntiga", () => {
    // Arrange: no mesmo dia, vale a que foi registrada por último.
    const itens = [
      { ...item({ dataDoStatus: "2024-03-03" }), id: "antiga" },
      { ...item({ statusDesde: "2026-12-22T15:00:00Z" }), id: "primeira do dia" },
      { ...item({ statusDesde: "2026-12-22T18:00:00Z" }), id: "última do dia" },
      { ...item({ dataDoStatus: "2025-01-01" }), id: "do meio" },
    ];

    // Act
    const obras = conclusoes(itens, FUSO);

    // Assert
    expect(obras.map(({ id }) => id)).toEqual(["última do dia", "primeira do dia", "do meio", "antiga"]);
  });
});

const obra = (dia: string, midia: Midia = "filme", nota: number | null = null) => ({ dia, midia, nota });

/** As conclusões de "Desde sempre", no Gherkin: as notas são guardadas de 1 a 10. */
const DO_CENARIO = [
  obra("2026-02-01", "filme", 9),
  obra("2026-01-20", "livro", 10),
  obra("2026-01-10", "livro", 8),
  obra("2024-12-31", "filme", 8),
  obra("2024-05-02", "filme", 6),
  obra("2024-04-02", "serie"),
  obra("2024-01-01", "jogo", 7),
];

describe("noRecorte", () => {
  it.each([
    ["DesdeSempre", "sempre", null, 7],
    ["Um ano", 2024, null, 4],
    ["Uma mídia", "sempre", "filme", 3],
    ["Uma mídia num ano", 2024, "filme", 2],
    ["Um ano sem a mídia", 2026, "jogo", 0],
    ["Um ano vazio", 2025, null, 0],
  ] as const)("noRecorte_%s_SoAsDoRecorte", (_, periodo, midia, quantas) => {
    // Act
    const obras = noRecorte(DO_CENARIO, { periodo, midia });

    // Assert
    expect(obras).toHaveLength(quantas);
    expect(obras.every((uma) => (periodo === "sempre" || uma.dia.startsWith(String(periodo))) && (midia === null || uma.midia === midia))).toBe(true);
  });
});

describe("anosComConclusoes", () => {
  it("anosComConclusoes_2026E2024E1998_SemOsVaziosNemRepetidos", () => {
    // Arrange
    const obras = [obra("1998-07-01"), obra("2026-02-01"), obra("2024-12-31"), obra("2024-01-01")];

    // Act
    const anos = anosComConclusoes(obras);

    // Assert
    expect(anos).toEqual([2026, 2024, 1998]);
  });
});

describe("resumoDasObras", () => {
  it.each([
    ["TodasAsMidias", null, 7, 4],
    ["Filmes", "filme", 3, 3.8],
    ["Series", "serie", 1, null],
    ["Livros", "livro", 2, 4.5],
    ["Jogos", "jogo", 1, 3.5],
  ] as const)("resumoDasObras_%s_OTotalEANotaMedia", (_, midia, quantas, media) => {
    // Act
    const resumo = resumoDasObras(noRecorte(DO_CENARIO, { periodo: "sempre", midia }));

    // Assert
    expect(resumo).toEqual({ quantas, media });
  });
});

describe("progressoDoPeriodo", () => {
  it.each([
    ["DesdeSempre", "sempre", { paginas: 2400, episodios: 120 }],
    ["UmAno", 2026, { paginas: 1830, episodios: 64 }],
    ["UmAnoAntesDaConta", 1998, { paginas: 0, episodios: 0 }],
  ] as const)("progressoDoPeriodo_%s_SomaOQueFoiRegistrado", (_, periodo, esperado) => {
    // Arrange
    const porAno = [
      { ano: 2025, paginas: 570, episodios: 56 },
      { ano: 2026, paginas: 1830, episodios: 64 },
    ];

    // Act
    const progresso = progressoDoPeriodo(porAno, periodo);

    // Assert
    expect(progresso).toEqual(esperado);
  });
});
