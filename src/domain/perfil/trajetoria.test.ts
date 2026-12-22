import { describe, expect, it } from "vitest";
import { conclusoes, type ItemDaTrajetoria } from "./trajetoria";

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
