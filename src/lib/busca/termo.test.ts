import { describe, expect, it } from "vitest";
import { podeBuscar, termoParaOpenLibrary } from "./termo";

describe("podeBuscar", () => {
  it("podeBuscar_DuasLetras_Busca", () => {
    // Arrange
    const termo = "du";

    // Act
    const busca = podeBuscar(termo);

    // Assert
    expect(busca).toBe(true);
  });

  it("podeBuscar_UmaLetra_NaoBusca", () => {
    // Arrange: um abaixo do mínimo
    const termo = "d";

    // Act
    const busca = podeBuscar(termo);

    // Assert
    expect(busca).toBe(false);
  });

  it("podeBuscar_UmaLetraComEspacosEmVolta_NaoBusca", () => {
    // Arrange: os espaços não contam como letras
    const termo = " d ";

    // Act
    const busca = podeBuscar(termo);

    // Assert
    expect(busca).toBe(false);
  });

  // Tabela do Esquema "Quantas letras a busca precisa": um abaixo (1), o mínimo (2) e um acima (3).
  it.each([
    ["", false],
    ["d", false],
    ["du", true],
    ["dun", true],
    [" d ", false],
    ["  du  ", true],
  ])("podeBuscar_Termo'%s'_%s", (termo, esperado) => {
    // Act
    const busca = podeBuscar(termo);

    // Assert
    expect(busca).toBe(esperado);
  });
});

describe("termoParaOpenLibrary", () => {
  it("termoParaOpenLibrary_ComDoisPontos_TiraOsDoisPontos", () => {
    // Arrange: o caso do spike S0-08
    const termo = "Grande Sertão: Veredas";

    // Act
    const limpo = termoParaOpenLibrary(termo);

    // Assert
    expect(limpo).toBe("Grande Sertão Veredas");
  });

  it("termoParaOpenLibrary_DoisPontosColados_ViramEspaco", () => {
    // Arrange: sem espaço depois dos dois-pontos, as palavras não podem grudar
    const termo = "Duna:Messias";

    // Act
    const limpo = termoParaOpenLibrary(termo);

    // Assert
    expect(limpo).toBe("Duna Messias");
  });

  it("termoParaOpenLibrary_ComParentesesEAspas_TiraOsSinais", () => {
    // Arrange: parênteses e aspas também são sinais da consulta da Open Library
    const termo = 'Duna (edição "especial")';

    // Act
    const limpo = termoParaOpenLibrary(termo);

    // Assert
    expect(limpo).toBe("Duna edição especial");
  });

  // Termos comuns ficam como estão; acentos e hífens são texto, não sinais.
  it.each([
    ["Duna", "Duna"],
    ["Capitães da Areia", "Capitães da Areia"],
    ["Guerra-e-Paz", "Guerra-e-Paz"],
    ["  O   Hobbit  ", "O Hobbit"],
  ])("termoParaOpenLibrary_'%s'_'%s'", (termo, esperado) => {
    // Act
    const limpo = termoParaOpenLibrary(termo);

    // Assert
    expect(limpo).toBe(esperado);
  });
});
