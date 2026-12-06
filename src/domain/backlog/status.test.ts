import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { nomeDoStatus, podeMudarDeStatus, type StatusDoItem } from "./status";

// Tabela do Esquema "O que já está no backlog mostra o status atual" (docs/features/ql-03-adicionar.feature).
describe("nomeDoStatus", () => {
  it.each<[StatusDoItem, Midia, string]>([
    ["quero", "filme", "Quero"],
    ["em_andamento", "livro", "Lendo"],
    ["em_andamento", "serie", "Assistindo"],
    ["em_andamento", "filme", "Assistindo"],
    ["em_andamento", "jogo", "Jogando"],
    ["pausado", "jogo", "Pausado"],
    ["concluido", "filme", "Concluído"],
    ["abandonado", "livro", "Abandonado"],
  ])("nomeDoStatus_%s_%s_Mostra %s", (status, midia, esperado) => {
    // Act
    const nome = nomeDoStatus(status, midia);

    // Assert
    expect(nome).toBe(esperado);
  });
});

// A tabela de transições de docs/regras-do-jogo.md: cada célula vira um teste (QL-04).
describe("podeMudarDeStatus", () => {
  it("podeMudarDeStatus_DeQueroParaEmAndamento_Pode", () => {
    // Arrange
    const de = "quero";

    // Act
    const pode = podeMudarDeStatus(de, "em_andamento");

    // Assert
    expect(pode).toBe(true);
  });

  it("podeMudarDeStatus_DeQueroParaPausado_NaoPode", () => {
    // Arrange: não dá para pausar o que não começou
    const de = "quero";

    // Act
    const pode = podeMudarDeStatus(de, "pausado");

    // Assert
    expect(pode).toBe(false);
  });

  it("podeMudarDeStatus_DeAbandonadoParaPausado_NaoPode", () => {
    // Arrange: Pausado só vem de Em andamento
    const de = "abandonado";

    // Act
    const pode = podeMudarDeStatus(de, "pausado");

    // Assert
    expect(pode).toBe(false);
  });

  it("podeMudarDeStatus_DeConcluidoParaQuero_NaoPode", () => {
    // Arrange: de Concluído, só desmarcando
    const de = "concluido";

    // Act
    const pode = podeMudarDeStatus(de, "quero");

    // Assert
    expect(pode).toBe(false);
  });

  it("podeMudarDeStatus_ParaOMesmoStatus_NaoPode", () => {
    // Arrange: a diagonal da tabela ("—") não é uma mudança
    const de = "quero";

    // Act
    const pode = podeMudarDeStatus(de, "quero");

    // Assert
    expect(pode).toBe(false);
  });
});
