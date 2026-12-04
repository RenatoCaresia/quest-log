import { describe, expect, it } from "vitest";
import { notaDoPublico, notaEmEstrelas } from "./nota";

describe("notaEmEstrelas", () => {
  it("notaEmEstrelas_TmdbOitoESeis_QuatroETres", () => {
    // Arrange: o TMDB vai de 0 a 10
    const nota = 8.6;

    // Act
    const estrelas = notaEmEstrelas(nota, 10);

    // Assert
    expect(estrelas).toBe(4.3);
  });

  it("notaEmEstrelas_TmdbDez_CincoEstrelas", () => {
    // Arrange: o topo da escala
    const nota = 10;

    // Act
    const estrelas = notaEmEstrelas(nota, 10);

    // Assert
    expect(estrelas).toBe(5);
  });

  it("notaEmEstrelas_SemNota_Nulo", () => {
    // Arrange: ninguém deu nota, e a capa mostra "sem nota"
    const nota = null;

    // Act
    const estrelas = notaEmEstrelas(nota, 10);

    // Assert
    expect(estrelas).toBeNull();
  });

  // Tabela do Esquema "A nota de todas as fontes na mesma escala de 5 estrelas", com o
  // arredondamento na metade: 4,35 sobe para 4,4 e 3,625 fica em 3,6.
  it.each([
    [8.6, 10, 4.3],
    [10, 10, 5],
    [0, 10, 0],
    [8.7, 10, 4.4],
    [7.25, 10, 3.6],
    [86, 100, 4.3],
    [87, 100, 4.4],
    [4.3, 5, 4.3],
    [5, 5, 5],
  ])("notaEmEstrelas_%sDe%s_%s", (nota, maximo, esperado) => {
    // Act
    const estrelas = notaEmEstrelas(nota, maximo);

    // Assert
    expect(estrelas).toBe(esperado);
  });
});

describe("notaDoPublico", () => {
  it("notaDoPublico_MuitasAvaliacoes_MostraANota", () => {
    // Arrange: Duna (2021) no TMDB, das respostas gravadas
    const nota = 7.8;
    const avaliacoes = 16105;

    // Act
    const estrelas = notaDoPublico(nota, avaliacoes, 10);

    // Assert
    expect(estrelas).toBe(3.9);
  });

  it("notaDoPublico_UmaAvaliacaoSo_SemNota", () => {
    // Arrange: "Duna World News" no TMDB, nota 10 com uma avaliação só
    const nota = 10;
    const avaliacoes = 1;

    // Act
    const estrelas = notaDoPublico(nota, avaliacoes, 10);

    // Assert
    expect(estrelas).toBeNull();
  });

  // Tabela do Esquema "Nota com poucas avaliações": 0, um abaixo (4), o mínimo (5) e um acima (6).
  // Sem o número de avaliações (a Open Library às vezes não manda), também fica sem nota.
  it.each([
    [0, null],
    [4, null],
    [5, 4.3],
    [6, 4.3],
    [null, null],
    [undefined, null],
  ])("notaDoPublico_%sAvaliacoes_%s", (avaliacoes, esperado) => {
    // Act
    const estrelas = notaDoPublico(8.6, avaliacoes, 10);

    // Assert
    expect(estrelas).toBe(esperado);
  });
});
