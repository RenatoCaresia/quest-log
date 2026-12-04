import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { nomeDoStatus, type StatusDoItem } from "./status";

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
