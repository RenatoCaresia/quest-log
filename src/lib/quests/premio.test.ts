import { describe, expect, it } from "vitest";
import { criarASeguinte, fatoDaMeta, fatoDaQuest, mesDaConclusao } from "./premio";

// O que a comemoração de uma quest ou de uma meta escreve (docs/features/ql-07-quests-e-metas.feature).
const FUSO = "America/Sao_Paulo";

describe("fatoDaQuest", () => {
  // O último dia é 30 de dezembro: o prazo termina à meia-noite do dia 31, em São Paulo.
  const TERMINA = "2026-12-31T03:00:00Z";
  it.each([
    ["2026-12-21T15:00:00Z", "9 dias antes do prazo"],
    ["2026-12-28T15:00:00Z", "2 dias antes do prazo"],
    ["2026-12-29T15:00:00Z", "1 dia antes do prazo"],
    ["2026-12-30T03:00:00Z", "no último dia do prazo"],
    ["2026-12-31T02:59:59Z", "no último dia do prazo"],
  ])("fatoDaQuest_CompletadaEm%s_%s", (completadaEm, esperado) => {
    // Act
    const fato = fatoDaQuest(TERMINA, new Date(completadaEm), FUSO);

    // Assert
    expect(fato).toBe(esperado);
  });
});

describe("fatoDaMeta", () => {
  const TERMINA = "2027-01-01T03:00:00Z";
  it.each([
    ["filme", 0, "2026-12-21T15:00:00Z", "10 dias antes de o ano acabar"],
    ["filme", 7412, "2026-12-21T15:00:00Z", "10 dias antes de o ano acabar"],
    ["serie", 0, "2026-12-30T15:00:00Z", "1 dia antes de o ano acabar"],
    ["jogo", 0, "2026-12-31T15:00:00Z", "no último dia do ano"],
    ["livro", 7412, "2026-12-21T15:00:00Z", "7.412 páginas lidas no ano"],
    ["livro", 1, "2026-12-21T15:00:00Z", "1 página lida no ano"],
    ["livro", 0, "2026-12-21T15:00:00Z", "10 dias antes de o ano acabar"],
  ] as const)("fatoDaMeta_%sCom%sPaginasEm%s_%s", (midia, paginas, completadaEm, esperado) => {
    // Act
    const fato = fatoDaMeta({ midia, terminaEm: TERMINA }, paginas, new Date(completadaEm), FUSO);

    // Assert
    expect(fato).toBe(esperado);
  });
});

describe("mesDaConclusao", () => {
  // 1º de julho à 1h em Londres ainda é junho em São Paulo.
  it.each([
    ["2026-07-01T02:59:59Z", "junho"],
    ["2026-07-01T03:00:00Z", "julho"],
    ["2026-03-10T15:00:00Z", "março"],
  ])("mesDaConclusao_%s_%s", (instante, esperado) => {
    // Act
    const mes = mesDaConclusao(instante, FUSO);

    // Assert
    expect(mes).toBe(esperado);
  });
});

describe("criarASeguinte", () => {
  const DEZEMBRO = { agora: new Date("2026-12-21T15:00:00Z"), fuso: FUSO };
  const DE_LIVROS = { midia: "livro", ano: 2026 } as const;

  it("criarASeguinte_EmDezembroSemADoAnoQueVem_OConviteComOEndereco", () => {
    // Act: já há a de filmes de 2027, mas não a de livros
    const convite = criarASeguinte(DE_LIVROS, [DE_LIVROS, { midia: "filme", ano: 2027 }], DEZEMBRO);

    // Assert
    expect(convite).toEqual({ texto: "Criar a meta de 2027", href: "/quests#criar-meta-livro-2027" });
  });

  it.each([
    ["JaTemADoAnoQueVem", [DE_LIVROS, { midia: "livro", ano: 2027 }] as const, DEZEMBRO],
    ["EmNovembro", [DE_LIVROS], { agora: new Date("2026-12-01T02:59:59Z"), fuso: FUSO }],
    ["AMetaJaEDoAnoQueVem", [{ midia: "livro", ano: 2027 }] as const, DEZEMBRO],
  ])("criarASeguinte_%s_SemConvite", (cenario, metas, relogio) => {
    // Act
    const convite = criarASeguinte(cenario === "AMetaJaEDoAnoQueVem" ? { midia: "livro", ano: 2027 } : DE_LIVROS, metas, relogio);

    // Assert
    expect(convite).toBeNull();
  });
});
