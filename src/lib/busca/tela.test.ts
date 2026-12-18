import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { FileiraDoEmAlta } from "./emAlta";
import type { Midia, ResultadoDaBusca } from "./resultado";
import {
  anuncioDaBusca,
  avisoDeAdicionado,
  avisoDeMudado,
  avisoForaDoAr,
  blocosDoEmAlta,
  contarPorMidia,
  nomesDaFileira,
  detalheDaCapa,
  dicaDosLivros,
  linhaDoTituloOriginal,
  midiasPorExtenso,
  notaNaCapa,
  proximoFiltro,
  resumoDaBusca,
  rotuloDaSeta,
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

describe("linhaDoTituloOriginal", () => {
  it.each<[Midia, string | null, string | null]>([
    ["livro", "The Name of the Wind", "Título original: The Name of the Wind"],
    ["livro", null, null],
    ["filme", "Dune", null],
  ])("linhaDoTituloOriginal_%s_%s_Mostra '%s'", (midia, tituloOriginal, esperado) => {
    // Act
    const linha = linhaDoTituloOriginal({ midia, tituloOriginal });

    // Assert
    expect(linha).toBe(esperado);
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

  // No Backlog (QL-04), o selo conta itens, e não resultados.
  it.each<[number, string]>([
    [1, "Livros: 1 item"],
    [3, "Livros: 3 itens"],
  ])("rotuloDoFiltro_NoBacklogCom %i_Diz '%s'", (quantos, esperado) => {
    // Act
    const rotulo = rotuloDoFiltro("livro", quantos, false, ["item", "itens"]);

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

// A dica dos livros (docs/features/ql-02-busca.feature, "Quando aparece a dica dos livros").
describe("dicaDosLivros", () => {
  const DICA = "Não achou o livro? Busque pelo título original ou pelo nome do autor.";

  it.each<[string, Midia[], Midia[], string | null]>([
    ["FilmesSemLivro_MostraADica", ["filme", "serie"], [], DICA],
    ["NenhumResultado_MostraADica", [], [], DICA],
    ["UmLivro_SemDica", ["filme", "livro"], [], null],
    ["SemLivroComAOpenLibraryForaDoAr_SemDica", ["filme"], ["livro"], null],
    ["SemLivroComOTmdbForaDoAr_MostraADica", ["jogo"], ["filme", "serie"], DICA],
    ["TodasAsFontesForaDoAr_SemDica", [], ["filme", "serie", "jogo", "livro"], null],
  ])("dicaDosLivros_%s", (_caso, midias, foraDoAr, esperado) => {
    // Arrange
    const resultados = midias.map((midia) => ({ midia }));

    // Act
    const dica = dicaDosLivros(resultados, foraDoAr);

    // Assert
    expect(dica).toBe(esperado);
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
  it.each([
    ["filme", "quero", "Duna entrou no backlog como Quero."],
    ["livro", "em_andamento", "Duna entrou no backlog como Lendo."],
    ["filme", "concluido", "Duna entrou no backlog como Concluído."],
  ] as const)("avisoDeAdicionado_%s_%s_%s", (midia, status, esperado) => {
    // Act
    const aviso = avisoDeAdicionado({ titulo: "Duna", midia }, status);

    // Assert
    expect(aviso).toBe(esperado);
  });
});

describe("avisoDeMudado", () => {
  it("avisoDeMudado_JogoEmAndamento_DizJogando", () => {
    // Act
    const aviso = avisoDeMudado({ titulo: "Hades", midia: "jogo" }, "em_andamento");

    // Assert
    expect(aviso).toBe("Hades mudou para Jogando.");
  });
});

describe("rotuloDaSeta", () => {
  it.each([
    [null, "Adicionar Hades (jogo) com outro status"],
    ["quero", "Mudar o status de Hades (jogo)"],
  ] as const)("rotuloDaSeta_Status%s_%s", (status, esperado) => {
    // Act
    const rotulo = rotuloDaSeta({ titulo: "Hades", midia: "jogo" }, status);

    // Assert
    expect(rotulo).toBe(esperado);
  });
});

// O "Em alta" na busca vazia (docs/features/ql-11-em-alta.feature).
describe("blocosDoEmAlta", () => {
  /** Uma fileira com um título só, que basta para a ordem. */
  const fileira = (midia: Midia): FileiraDoEmAlta => ({
    midia,
    resultados: [{ id: midia, midia, titulo: midia, tituloOriginal: null, ano: null, autoria: null, capa: null, nota: null }],
  });

  it("blocosDoEmAlta_QuatroFileiras_NaOrdemDasMidias", () => {
    // Arrange
    const resposta = { fileiras: [fileira("filme"), fileira("serie"), fileira("jogo"), fileira("livro")], foraDoAr: [] };

    // Act
    const blocos = blocosDoEmAlta(resposta);

    // Assert
    expect(blocos.map((bloco) => (bloco.tipo === "fileira" ? bloco.midia : bloco.texto))).toEqual([
      "filme",
      "serie",
      "jogo",
      "livro",
    ]);
  });

  it.each<[string, Midia[], Midia[], string[]]>([
    [
      "TmdbForaDoAr_UmAvisoNoLugarDeFilmesESeries",
      ["jogo", "livro"],
      ["filme", "serie"],
      ["Não deu para ver o que está em alta em filmes e séries agora.", "jogo", "livro"],
    ],
    [
      "IgdbForaDoAr_AvisoNoLugarDeJogos",
      ["filme", "serie", "livro"],
      ["jogo"],
      ["filme", "serie", "Não deu para ver o que está em alta em jogos agora.", "livro"],
    ],
    [
      "OpenLibraryForaDoAr_AvisoNoLugarDeLivros",
      ["filme", "serie", "jogo"],
      ["livro"],
      ["filme", "serie", "jogo", "Não deu para ver o que está em alta em livros agora."],
    ],
    [
      "SeriesELivrosForaDoAr_UmAvisoNoLugarDeCada",
      ["filme", "jogo"],
      ["serie", "livro"],
      [
        "filme",
        "Não deu para ver o que está em alta em séries agora.",
        "jogo",
        "Não deu para ver o que está em alta em livros agora.",
      ],
    ],
    ["OpenLibrarySemLivros_SemFileiraESemAviso", ["filme", "serie", "jogo"], [], ["filme", "serie", "jogo"]],
    [
      "TodasForaDoAr_UmAvisoSo",
      [],
      ["filme", "serie", "jogo", "livro"],
      ["Não deu para ver o que está em alta agora."],
    ],
  ])("blocosDoEmAlta_%s", (_caso, comFileira, foraDoAr, esperado) => {
    // Arrange
    const resposta = { fileiras: comFileira.map(fileira), foraDoAr };

    // Act
    const blocos = blocosDoEmAlta(resposta);

    // Assert
    expect(blocos.map((bloco) => (bloco.tipo === "fileira" ? bloco.midia : bloco.texto))).toEqual(esperado);
  });
});

describe("nomesDaFileira", () => {
  it.each<[Midia, string, string]>([
    ["filme", "Filmes", "Filmes em alta"],
    ["serie", "Séries", "Séries em alta"],
    ["jogo", "Jogos", "Jogos em alta"],
    ["livro", "Livros", "Livros em alta"],
  ])("nomesDaFileira_%s_%s", (midia, titulo, lista) => {
    // Act
    const nomes = nomesDaFileira(midia);

    // Assert
    expect(nomes).toEqual({ titulo, lista });
  });
});
