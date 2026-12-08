import { describe, expect, it } from "vitest";
import { calcularNivel, mudancaDeNivel, progressoNoNivel, tituloDoNivel, type MudancaDeNivel } from "./nivel";

describe("calcularNivel", () => {
  // Cada linha é um exemplo do Esquema do Cenário de
  // docs/features/ql-05-xp-e-niveis.feature: [xp, nível esperado].
  it.each([
    // Sem XP (o -1 está no teste de erro, logo abaixo)
    [0, 1],
    [1, 1],
    // Limite do nível 2
    [999, 1],
    [1000, 2],
    [1001, 2],
    // Limite do nível 3
    [2999, 2],
    [3000, 3],
    [3001, 3],
    // Limite do nível 5
    [9999, 4],
    [10000, 5],
    [10001, 5],
    // Sem nível máximo
    [190000, 20],
    [990000, 45],
  ])("calcularNivel_Com%iXp_RetornaNivel%i", (xp, nivelEsperado) => {
    // Arrange: o XP e o nível esperado vêm da linha da tabela

    // Act
    const nivel = calcularNivel(xp);

    // Assert
    expect(nivel).toBe(nivelEsperado);
  });

  it("calcularNivel_ComXpNegativo_LancaErro", () => {
    // Arrange
    const xp = -1;

    // Act
    const calcular = () => calcularNivel(xp);

    // Assert
    expect(calcular).toThrow(RangeError);
    // A mensagem diz qual XP chegou, para achar a origem do erro (apontado pelo Stryker).
    expect(calcular).toThrow("XP inválido: -1");
  });
});

describe("mudancaDeNivel", () => {
  it("mudancaDeNivel_De500Para1000_SobeParaONivel2", () => {
    // Act
    const mudanca = mudancaDeNivel(500, 1000);

    // Assert
    expect(mudanca).toEqual({ tipo: "subiu", nivel: 2 });
  });

  // Esquema "Subir de nível ao concluir" e cenário "Voltar de nível ao desmarcar", com os
  // limites dos dois lados: [XP antes, XP depois, mudança].
  it.each<[number, number, MudancaDeNivel | null]>([
    [499, 999, null],
    [500, 1000, { tipo: "subiu", nivel: 2 }],
    [501, 1001, { tipo: "subiu", nivel: 2 }],
    [2500, 3000, { tipo: "subiu", nivel: 3 }],
    [700, 700, null],
    [1500, 1000, null],
    [1001, 1000, null],
    [1000, 999, { tipo: "voltou", nivel: 1 }],
    [1100, 600, { tipo: "voltou", nivel: 1 }],
    [3000, 800, { tipo: "voltou", nivel: 1 }],
  ])("mudancaDeNivel_De%iPara%i_%j", (antes, depois, esperado) => {
    // Act
    const mudanca = mudancaDeNivel(antes, depois);

    // Assert
    expect(mudanca).toEqual(esperado);
  });
});

// Os títulos provisórios de docs/regras-do-jogo.md ("Níveis"), para o Início (QL-08).
describe("tituloDoNivel", () => {
  // Valores-limite de cada faixa: o primeiro e o último nível dela.
  it.each([
    [1, "Aprendiz"],
    [4, "Aprendiz"],
    [5, "Aventureiro"],
    [9, "Aventureiro"],
    [10, "Veterano"],
    [19, "Veterano"],
    [20, "Lenda"],
    [45, "Lenda"],
  ])("tituloDoNivel_Nivel%i_%s", (nivel, esperado) => {
    // Act
    const titulo = tituloDoNivel(nivel);

    // Assert
    expect(titulo).toBe(esperado);
  });
});

// "5.500 / 12.000 XP até o nível 13": quanto já foi feito no nível e quanto ele custa inteiro.
describe("progressoNoNivel", () => {
  // Valores-limite nas viradas de nível: um abaixo, o valor exato e um acima.
  it.each([
    [0, 1, 0, 1000],
    [999, 1, 999, 1000],
    [1000, 2, 0, 2000],
    [1001, 2, 1, 2000],
    [65999, 11, 10999, 11000],
    [66000, 12, 0, 12000],
    [71500, 12, 5500, 12000],
  ])("progressoNoNivel_Com%iXp_Nivel%iCom%iDe%i", (xp, nivel, xpNoNivel, xpDoNivel) => {
    // Act
    const progresso = progressoNoNivel(xp);

    // Assert
    expect(progresso).toEqual({ nivel, xpNoNivel, xpDoNivel });
  });
});
