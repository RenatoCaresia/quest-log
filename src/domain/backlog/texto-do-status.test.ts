import { describe, expect, it } from "vitest";
import { textoDoStatus } from "./texto-do-status";

const SAO_PAULO = "America/Sao_Paulo";
const HOJE = { agora: new Date("2026-12-06T20:00:00Z"), fuso: SAO_PAULO };

describe("textoDoStatus", () => {
  it("textoDoStatus_LivroEmAndamentoNesteAno_LendoDesdeODiaEOMes", () => {
    // Arrange
    const item = { status: "em_andamento" as const, midia: "livro" as const, desde: new Date("2026-11-12T15:00:00Z") };

    // Act
    const texto = textoDoStatus(item, HOJE);

    // Assert
    expect(texto).toBe("Lendo · desde 12 de novembro");
  });

  it("textoDoStatus_DesdeOutroAno_MostraOAno", () => {
    // Arrange
    const item = { status: "pausado" as const, midia: "jogo" as const, desde: new Date("2025-09-02T15:00:00Z") };

    // Act
    const texto = textoDoStatus(item, HOJE);

    // Assert
    expect(texto).toBe("Pausado · desde 2 de setembro de 2025");
  });

  it("textoDoStatus_NoPrimeiroDiaDoMes_UsaOOrdinal", () => {
    // Arrange: como se escreve no Brasil, "1º de dezembro"
    const item = { status: "quero" as const, midia: "filme" as const, desde: new Date("2026-12-01T15:00:00Z") };

    // Act
    const texto = textoDoStatus(item, HOJE);

    // Assert
    expect(texto).toBe("Quero · desde 1º de dezembro");
  });

  it("textoDoStatus_Concluido_DizEmQueDiaConcluiu", () => {
    // Arrange: concluir é um acontecimento, não um estado que continua
    const item = { status: "concluido" as const, midia: "filme" as const, desde: new Date("2026-11-28T15:00:00Z") };

    // Act
    const texto = textoDoStatus(item, HOJE);

    // Assert
    expect(texto).toBe("Concluído · em 28 de novembro");
  });

  it("textoDoStatus_Abandonado_DizEmQueDiaAbandonou", () => {
    // Arrange
    const item = { status: "abandonado" as const, midia: "serie" as const, desde: new Date("2026-08-30T15:00:00Z") };

    // Act
    const texto = textoDoStatus(item, HOJE);

    // Assert
    expect(texto).toBe("Abandonado · em 30 de agosto");
  });
});

describe("textoDoStatus, Esquema do Gherkin e o fuso", () => {
  // "Em andamento aparece com o nome da mídia" (docs/features/ql-04-backlog.feature).
  it.each([
    ["livro", "Lendo"],
    ["filme", "Assistindo"],
    ["serie", "Assistindo"],
    ["jogo", "Jogando"],
  ] as const)("textoDoStatus_%sEmAndamento_%sDesde12DeNovembro", (midia, nome) => {
    // Arrange
    const item = { status: "em_andamento" as const, midia, desde: new Date("2026-11-12T15:00:00Z") };

    // Act
    const texto = textoDoStatus(item, HOJE);

    // Assert
    expect(texto).toBe(`${nome} · desde 12 de novembro`);
  });

  // Valores-limite do fuso: a data é a de quem usa, e não a do servidor (que fica em UTC).
  it.each([
    ["2026-11-12T02:59:00Z", SAO_PAULO, "Lendo · desde 11 de novembro"],
    ["2026-11-12T03:00:00Z", SAO_PAULO, "Lendo · desde 12 de novembro"],
    ["2026-11-12T02:59:00Z", "UTC", "Lendo · desde 12 de novembro"],
  ])("textoDoStatus_Em%sNoFuso%s_%s", (instante, fuso, esperado) => {
    // Arrange
    const item = { status: "em_andamento" as const, midia: "livro" as const, desde: new Date(instante) };

    // Act
    const texto = textoDoStatus(item, { agora: HOJE.agora, fuso });

    // Assert
    expect(texto).toBe(esperado);
  });

  it.each([
    ["2027-01-01T02:59:00Z", "Concluído · em 31 de dezembro"],
    ["2027-01-01T03:00:00Z", "Concluído · em 1º de janeiro de 2027"],
  ])("textoDoStatus_ConcluidoEm%sNaViradaDoAno_%s", (instante, esperado) => {
    // Arrange: "agora" é 31/12/2026 à noite em São Paulo, mas já 2027 em UTC
    const item = { status: "concluido" as const, midia: "livro" as const, desde: new Date(instante) };

    // Act
    const texto = textoDoStatus(item, { agora: new Date("2027-01-01T02:30:00Z"), fuso: SAO_PAULO });

    // Assert
    expect(texto).toBe(esperado);
  });
});

// "A data do status é da pessoa" (docs/features/ql-04-backlog.feature): um dia do calendário, sem
// hora, que não muda com o fuso. O ano aparece quando não é o de agora no fuso de quem usa.
describe("textoDoStatus, com a data da pessoa", () => {
  it.each([
    ["2024-03-03", SAO_PAULO, "Concluído · em 3 de março de 2024"],
    ["2026-12-01", SAO_PAULO, "Concluído · em 1º de dezembro"],
    ["2026-12-01", "Pacific/Kiritimati", "Concluído · em 1º de dezembro"],
    ["2026-01-01", "Pacific/Pago_Pago", "Concluído · em 1º de janeiro"],
    ["1900-01-01", SAO_PAULO, "Concluído · em 1º de janeiro de 1900"],
    [null, SAO_PAULO, "Concluído · em 28 de novembro"],
  ])("textoDoStatus_DataDaPessoa%sNoFuso%s_%s", (data, fuso, esperado) => {
    // Arrange: registrado em 28 de novembro
    const item = { status: "concluido" as const, midia: "livro" as const, desde: new Date("2026-11-28T15:00:00Z"), data };

    // Act
    const texto = textoDoStatus(item, { agora: HOJE.agora, fuso });

    // Assert
    expect(texto).toBe(esperado);
  });
});
