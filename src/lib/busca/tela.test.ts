import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia, ResultadoDaBusca } from "./resultado";
import {
  anuncioDaBusca,
  avisoDeAdicionado,
  avisoForaDoAr,
  contarPorMidia,
  detalheDaCapa,
  midiasPorExtenso,
  notaNaCapa,
  proximoFiltro,
  resumoDaBusca,
  rotuloDaCapa,
  rotuloDoAdicionar,
  rotuloDoFiltro,
  rotuloDoSelo,
  seloDoBacklog,
} from "./tela";

describe("notaNaCapa", () => {
  it.each([
    [4.3, "4,3"],
    [5, "5,0"],
    [0.5, "0,5"],
    [null, "sem nota"],
  ])("notaNaCapa_%s_Mostra %s", (nota, esperado) => {
    // Act
    const texto = notaNaCapa(nota);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("detalheDaCapa", () => {
  it.each([
    ["Frank Herbert", 1965, "Frank Herbert · 1965"],
    [null, 2024, "2024"],
    ["Team Cherry", null, "Team Cherry"],
    [null, null, ""],
  ])("detalheDaCapa_%s_%s_Mostra '%s'", (autoria, ano, esperado) => {
    // Act
    const detalhe = detalheDaCapa({ autoria, ano });

    // Assert
    expect(detalhe).toBe(esperado);
  });
});

describe("midiasPorExtenso", () => {
  it.each<[Midia[], string]>([
    [["jogo"], "jogos"],
    [["filme", "serie"], "filmes e séries"],
    [["filme", "serie", "livro"], "filmes, séries e livros"],
  ])("midiasPorExtenso_%j_Mostra '%s'", (midias, esperado) => {
    // Act
    const texto = midiasPorExtenso(midias);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("anuncioDaBusca", () => {
  it.each([
    [0, "Nenhuma fita encontrada"],
    [1, "1 fita encontrada"],
    [2, "2 fitas encontradas"],
    [38, "38 fitas encontradas"],
  ])("anuncioDaBusca_%i_Anuncia '%s'", (total, esperado) => {
    // Act
    const anuncio = anuncioDaBusca(total);

    // Assert
    expect(anuncio).toBe(esperado);
  });
});

/** Um resultado só com a mídia, que é o que importa nos filtros. */
function da(midia: Midia, id: string = midia): ResultadoDaBusca {
  return { id, midia, titulo: id, tituloOriginal: null, ano: null, autoria: null, capa: null, nota: null };
}

describe("contarPorMidia", () => {
  it("contarPorMidia_DunaComTresMidias_ContaCadaUmaEZeroNaQueFaltou", () => {
    // Arrange
    const resultados = [da("filme", "f1"), da("livro", "l1"), da("filme", "f2"), da("serie", "s1")];

    // Act
    const contagem = contarPorMidia(resultados);

    // Assert
    expect(contagem).toEqual({ filme: 2, serie: 1, jogo: 0, livro: 1 });
  });
});

describe("proximoFiltro", () => {
  it.each<[Midia | null, Midia, Midia | null]>([
    [null, "livro", "livro"],
    ["filme", "livro", "livro"],
    ["livro", "livro", null],
  ])("proximoFiltro_Em%sTocaEm%s_Fica %s", (atual, tocado, esperado) => {
    // Act
    const filtro = proximoFiltro(atual, tocado);

    // Assert
    expect(filtro).toBe(esperado);
  });
});

describe("resumoDaBusca", () => {
  it.each<[number, Midia | null, number, string]>([
    [12, null, 12, "Tudo · 12 fitas"],
    [1, null, 1, "Tudo · 1 fita"],
    [12, "livro", 3, "Só livros · 3"],
    [12, "serie", 1, "Só séries · 1"],
  ])("resumoDaBusca_%i_%s_%i_Mostra '%s'", (total, filtro, noFiltro, esperado) => {
    // Act
    const resumo = resumoDaBusca(total, filtro, noFiltro);

    // Assert
    expect(resumo).toBe(esperado);
  });
});

describe("rotuloDaCapa", () => {
  it.each<[Partial<ResultadoDaBusca>, string]>([
    [{ titulo: "Duna", midia: "livro", autoria: "Frank Herbert", ano: 1965, nota: 4.3 }, "Duna, livro, Frank Herbert · 1965, nota 4,3 de 5"],
    [{ titulo: "Duna: A Profecia", midia: "serie", ano: 2024, nota: null }, "Duna: A Profecia, série, 2024, sem nota"],
    [{ titulo: "Dune", midia: "jogo", nota: 3.8 }, "Dune, jogo, nota 3,8 de 5"],
  ])("rotuloDaCapa_%j_Diz '%s'", (campos, esperado) => {
    // Arrange
    const resultado = { ...da(campos.midia ?? "filme"), ...campos };

    // Act
    const rotulo = rotuloDaCapa(resultado);

    // Assert
    expect(rotulo).toBe(esperado);
  });
});

describe("rotuloDoFiltro", () => {
  it.each<[Midia, number, boolean, string]>([
    ["livro", 3, false, "Livros: 3 resultados"],
    ["serie", 1, false, "Séries: 1 resultado"],
    // O selo mostra "0", e o número que se vê tem que estar no nome (WCAG 2.5.3).
    ["filme", 0, false, "Filmes: 0 resultados"],
    ["jogo", 0, true, "Jogos: fora do ar agora"],
  ])("rotuloDoFiltro_%s_%i_ForaDoAr%s_Diz '%s'", (midia, quantos, foraDoAr, esperado) => {
    // Act
    const rotulo = rotuloDoFiltro(midia, quantos, foraDoAr);

    // Assert
    expect(rotulo).toBe(esperado);
  });
});

// Tabela do Esquema "Uma fonte fora do ar ou demorando", mais os casos de nenhuma e de todas.
describe("avisoForaDoAr", () => {
  it.each<[Midia[], string | null]>([
    [[], null],
    [["filme", "serie"], "Não conseguimos buscar filmes e séries agora. Mostrando o resto."],
    [["jogo"], "Não conseguimos buscar jogos agora. Mostrando o resto."],
    [["livro"], "Não conseguimos buscar livros agora. Mostrando o resto."],
    [["filme", "serie", "jogo", "livro"], "Não deu para buscar agora. Confira a sua conexão."],
  ])("avisoForaDoAr_%j_Diz %s", (foraDoAr, esperado) => {
    // Act
    const aviso = avisoForaDoAr(foraDoAr);

    // Assert
    expect(aviso).toBe(esperado);
  });
});

// Os nomes do adicionar (docs/features/ql-03-adicionar.feature, "O leitor de tela sabe o que aconteceu").
describe("rotuloDoAdicionar", () => {
  it("rotuloDoAdicionar_FilmeDuna_AdicionarDunaFilmeAoBacklog", () => {
    // Act
    const rotulo = rotuloDoAdicionar({ titulo: "Duna", midia: "filme" });

    // Assert
    expect(rotulo).toBe("Adicionar Duna (filme) ao backlog");
  });
});

describe("seloDoBacklog e rotuloDoSelo", () => {
  it.each<[StatusDoItem, Midia, string, string]>([
    ["quero", "filme", "No backlog · Quero", "Duna (filme), no backlog · Quero: ver o backlog"],
    ["em_andamento", "livro", "No backlog · Lendo", "Duna (livro), no backlog · Lendo: ver o backlog"],
  ])("selo_%s_%s_Mostra '%s'", (status, midia, selo, rotulo) => {
    // Act
    const visivel = seloDoBacklog(status, midia);
    const nome = rotuloDoSelo({ titulo: "Duna", midia }, status);

    // Assert
    expect({ visivel, nome }).toEqual({ visivel: selo, nome: rotulo });
  });
});

describe("avisoDeAdicionado", () => {
  it("avisoDeAdicionado_Duna_EntrouComoQuero", () => {
    // Act
    const aviso = avisoDeAdicionado("Duna");

    // Assert
    expect(aviso).toBe("Duna entrou no backlog como Quero.");
  });
});
