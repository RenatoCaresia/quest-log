import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { nomeDoStatus, podeEntrarComo, podeMudarDeStatus, rotuloDaMudanca, statusPossiveis, type StatusDoItem } from "./status";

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

// A tabela de transições de docs/regras-do-jogo.md (decidida em 01/12/2026): cada célula
// vira um teste, como pede a QL-04. Linhas: de; colunas: para.
//
//   De \ Para     | Quero | Em andamento  | Pausado | Concluído | Abandonado
//   Quero         |  —    |      ✓        |    ✗    |     ✓     |     ✓
//   Em andamento  |  ✓    |      —        |    ✓    |     ✓     |     ✓
//   Pausado       |  ✓    |      ✓        |    —    |     ✓     |     ✓
//   Concluído     |  ✗    | ✓ (desmarcar) |    ✗    |     —     |     ✗
//   Abandonado    |  ✓    |      ✓        |    ✗    |     ✓     |     —
describe("podeMudarDeStatus", () => {
  const PERMITIDAS: [StatusDoItem, StatusDoItem][] = [
    ["quero", "em_andamento"],
    ["quero", "concluido"],
    ["quero", "abandonado"],
    ["em_andamento", "quero"],
    ["em_andamento", "pausado"],
    ["em_andamento", "concluido"],
    ["em_andamento", "abandonado"],
    ["pausado", "quero"],
    ["pausado", "em_andamento"],
    ["pausado", "concluido"],
    ["pausado", "abandonado"],
    ["concluido", "em_andamento"],
    ["abandonado", "quero"],
    ["abandonado", "em_andamento"],
    ["abandonado", "concluido"],
  ];
  const PROIBIDAS: [StatusDoItem, StatusDoItem][] = [
    ["quero", "pausado"],
    ["concluido", "quero"],
    ["concluido", "pausado"],
    ["concluido", "abandonado"],
    ["abandonado", "pausado"],
  ];
  const MESMO_STATUS: [StatusDoItem, StatusDoItem][] = [
    ["quero", "quero"],
    ["em_andamento", "em_andamento"],
    ["pausado", "pausado"],
    ["concluido", "concluido"],
    ["abandonado", "abandonado"],
  ];

  it("a tabela tem as 15 permitidas e as 5 proibidas das regras do jogo", () => {
    // Arrange
    const foraDaDiagonal = PERMITIDAS.length + PROIBIDAS.length;

    // Act
    const celulas = foraDaDiagonal + MESMO_STATUS.length;

    // Assert: 5 × 5 células, sem faltar nem repetir nenhuma
    expect([PERMITIDAS.length, PROIBIDAS.length, celulas]).toEqual([15, 5, 25]);
    expect(new Set([...PERMITIDAS, ...PROIBIDAS, ...MESMO_STATUS].map((par) => par.join(">"))).size).toBe(25);
  });

  it.each(PERMITIDAS)("podeMudarDeStatus_De_%s_Para_%s_Pode", (de, para) => {
    // Arrange
    const origem = de;

    // Act
    const pode = podeMudarDeStatus(origem, para);

    // Assert
    expect(pode).toBe(true);
  });

  it.each(PROIBIDAS)("podeMudarDeStatus_De_%s_Para_%s_NaoPode", (de, para) => {
    // Arrange
    const origem = de;

    // Act
    const pode = podeMudarDeStatus(origem, para);

    // Assert
    expect(pode).toBe(false);
  });

  it.each(MESMO_STATUS)("podeMudarDeStatus_De_%s_Para_%s_NaoEMudanca", (de, para) => {
    // Arrange
    const origem = de;

    // Act
    const pode = podeMudarDeStatus(origem, para);

    // Assert
    expect(pode).toBe(false);
  });
});

describe("statusPossiveis", () => {
  // As opções da página do item, linha por linha da tabela, na ordem dos status.
  it.each<[StatusDoItem, StatusDoItem[]]>([
    ["quero", ["em_andamento", "concluido", "abandonado"]],
    ["em_andamento", ["quero", "pausado", "concluido", "abandonado"]],
    ["pausado", ["quero", "em_andamento", "concluido", "abandonado"]],
    ["concluido", ["em_andamento"]],
    ["abandonado", ["quero", "em_andamento", "concluido"]],
  ])("statusPossiveis_De_%s_Mostra_%j", (de, esperado) => {
    // Arrange
    const origem = de;

    // Act
    const opcoes = statusPossiveis(origem);

    // Assert
    expect(opcoes).toEqual(esperado);
  });
});

describe("rotuloDaMudanca", () => {
  // As opções da página do item: o nome do status, com Em andamento no nome da mídia, e
  // "Desmarcar conclusão" para sair de Concluído.
  it.each<[StatusDoItem, StatusDoItem, Midia, string]>([
    ["concluido", "em_andamento", "livro", "Desmarcar conclusão"],
    ["concluido", "em_andamento", "jogo", "Desmarcar conclusão"],
    ["quero", "em_andamento", "livro", "Lendo"],
    ["quero", "em_andamento", "serie", "Assistindo"],
    ["pausado", "em_andamento", "jogo", "Jogando"],
    ["em_andamento", "pausado", "jogo", "Pausado"],
    ["abandonado", "concluido", "filme", "Concluído"],
    ["em_andamento", "quero", "livro", "Quero"],
  ])("rotuloDaMudanca_De_%s_Para_%s_%s_%s", (de, para, midia, esperado) => {
    // Arrange
    const origem = de;

    // Act
    const rotulo = rotuloDaMudanca(origem, para, midia);

    // Assert
    expect(rotulo).toBe(esperado);
  });
});

// A regra "o toque simples adiciona como Quero, e a seta ao lado deixa escolher outro status"
// (docs/features/ql-03-adicionar.feature): uma linha por status, e o que não é status nenhum.
describe("podeEntrarComo", () => {
  it.each([
    ["quero", true],
    ["em_andamento", true],
    ["pausado", false],
    ["concluido", true],
    ["abandonado", true],
    ["qualquer", false],
    [undefined, false],
    [["concluido"], false],
  ])("podeEntrarComo_%j_%s", (status, esperado) => {
    // Act
    const pode = podeEntrarComo(status);

    // Assert
    expect(pode).toBe(esperado);
  });
});
