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
