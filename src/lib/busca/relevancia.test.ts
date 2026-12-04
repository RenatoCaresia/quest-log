import { describe, expect, it } from "vitest";
import { temAVer } from "./relevancia";

describe("temAVer", () => {
  it("temAVer_PalavraNoTitulo_Aparece", () => {
    // Arrange
    const textos = ["Duna"];

    // Act
    const aparece = temAVer("duna", textos);

    // Assert
    expect(aparece).toBe(true);
  });

  it("temAVer_PalavrasSeparadasPorPontuacao_Aparece", () => {
    // Arrange: o título tem dois-pontos entre as palavras buscadas
    const textos = ["Duna: Parte Dois", "Dune: Part Two"];

    // Act
    const aparece = temAVer("duna parte dois", textos);

    // Assert
    expect(aparece).toBe(true);
  });

  it("temAVer_PalavraDeUmaLetraForaDoTitulo_Aparece", () => {
    // Arrange: o "2" de "duna 2" tem 1 letra só; o título diz "Dois"
    const textos = ["Duna: Parte Dois", "Dune: Part Two"];

    // Act
    const aparece = temAVer("duna 2", textos);

    // Assert
    expect(aparece).toBe(true);
  });

  it("temAVer_TituloCurtoSemUmaDasPalavras_Aparece", () => {
    // Arrange: a Open Library guarda o livro do Guimarães Rosa como "Grande sertão"
    const textos = ["Grande sertão", "Grande sertão", "João Guimarães Rosa"];

    // Act
    const aparece = temAVer("grande sertão veredas", textos);

    // Assert
    expect(aparece).toBe(true);
  });

  it("temAVer_TermoSoComPalavrasDeUmaLetra_Aparece", () => {
    // Arrange: "a 2" passa do mínimo de 2 letras da busca, mas não tem palavra para conferir
    const textos = ["Duna: Parte Dois"];

    // Act
    const aparece = temAVer("a 2", textos);

    // Assert
    expect(aparece).toBe(true);
  });
});

// A tabela do Gherkin ("Alguma palavra buscada está no resultado"), com os limites.
describe("temAVer, tabela de decisão", () => {
  it.each([
    ["título original", true, "dune", ["Duna", "Dune"]],
    ["apóstrofo no meio", false, "duna", ["D'una matinada", "D'una matinada"]],
    ["palavra no meio do título", true, "duna", ["Casa na duna"]],
    ["título de uma edição", true, "duna", ["Dune", "Duna", "Frank Herbert"]],
    ["autor", true, "herbert", ["Dune", "Frank Herbert"]],
    ["título e autor juntos", true, "duna herbert", ["Dune", "Duna", "Frank Herbert"]],
    ["só em outro dado", false, "duna", ["Born a Crime", "Prohibit néixer", "Trevor Noah"]],
    ["acento no título", true, "sertao", ["Grande Sertão: Veredas"]],
    ["acento e maiúscula no termo", true, "SERTÃO", ["Grande Sertao: Veredas"]],
    ["palavra ainda sendo digitada", true, "dun", ["Duna"]],
    ["texto que a fonte não informou", true, "duna", [null, undefined, "Duna"]],
    ["só uma das palavras", true, "duna tolkien", ["Dune", "Duna", "Frank Herbert"]],
    ["nenhuma das palavras", false, "hobbit tolkien", ["Dune", "Duna", "Frank Herbert"]],
  ] as const)("temAVer_%s_Aparece%s", (_caso, esperado, termo, textos) => {
    // Arrange: termo e textos da linha da tabela

    // Act
    const aparece = temAVer(termo, textos);

    // Assert
    expect(aparece).toBe(esperado);
  });
});
