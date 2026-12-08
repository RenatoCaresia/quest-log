import { describe, expect, it } from "vitest";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { linhaQueSeOuve, linhaQueSeVe, retomadaNoCard, rotuloDoCardDoInicio, type RetomadaNoCard } from "./tela";

const serie = (onde: { temporada: number; episodio: number } | null, episodios = [9, 10]): ProgressoDoItem => ({ midia: "serie", onde, episodios });
const livro = (pagina: number | null, totalDePaginas: number | null): ProgressoDoItem => ({ midia: "livro", pagina, totalDePaginas });

// Uma linha por exemplo de "O que o card mostra" (docs/features/ql-08-inicio-e-perfil.feature).
describe("retomadaNoCard", () => {
  it.each<[string, ProgressoDoItem | null, RetomadaNoCard | null]>([
    [
      "SerieEmT1E3_UltimoVistoProximoEBarra",
      serie({ temporada: 1, episodio: 3 }),
      { linhas: [{ rotulo: "Último visto", texto: "T1 E3" }, { rotulo: "Próximo", texto: "T1 E4" }], barra: 15 },
    ],
    [
      "SerieSemEpisodio_NenhumMarcadoEProximoT1E1",
      serie(null),
      { linhas: [{ rotulo: null, texto: "Nenhum episódio marcado" }, { rotulo: "Próximo", texto: "T1 E1" }], barra: null },
    ],
    [
      "SerieNoUltimo_VoceViuOUltimo",
      serie({ temporada: 2, episodio: 10 }),
      { linhas: [{ rotulo: "Último visto", texto: "T2 E10" }, { rotulo: null, texto: "Você viu o último episódio" }], barra: 100 },
    ],
    [
      "SerieNoFimDaTemporada_ProximoNaSeguinte",
      serie({ temporada: 1, episodio: 9 }),
      { linhas: [{ rotulo: "Último visto", texto: "T1 E9" }, { rotulo: "Próximo", texto: "T2 E1" }], barra: 47 },
    ],
    [
      "SerieSemOsEpisodiosDoTmdb_SemProximoESemBarra",
      serie({ temporada: 1, episodio: 3 }, []),
      { linhas: [{ rotulo: "Último visto", texto: "T1 E3" }], barra: null },
    ],
    ["LivroComOTotal_PaginaEBarra", livro(120, 605), { linhas: [{ rotulo: null, texto: "Página 120 de 605" }], barra: 19 }],
    ["LivroSemOTotal_SemBarra", livro(40, null), { linhas: [{ rotulo: null, texto: "Página 40" }], barra: null }],
    ["LivroSemPagina_NenhumaPaginaSemBarra", livro(null, 605), { linhas: [{ rotulo: null, texto: "Nenhuma página registrada" }], barra: null }],
    ["JogoOuFilme_Nada", null, null],
  ])("retomadaNoCard_%s", (_cenario, progresso, esperado) => {
    // Act
    const retomada = retomadaNoCard(progresso);

    // Assert
    expect(retomada).toEqual(esperado);
  });
});

describe("linhaQueSeVe e linhaQueSeOuve", () => {
  it.each([
    ["Último visto", "T1 E3", "Último visto · T1 E3", "Último visto: T1 E3"],
    [null, "Página 40", "Página 40", "Página 40"],
  ])("linha_Rotulo%s_PontoNaTelaEDoisPontosNaVoz", (rotulo, texto, seVe, seOuve) => {
    // Act
    const linha = { rotulo, texto };

    // Assert
    expect(linhaQueSeVe(linha)).toBe(seVe);
    expect(linhaQueSeOuve(linha)).toBe(seOuve);
  });
});

describe("rotuloDoCardDoInicio", () => {
  it("rotuloDoCardDoInicio_SerieEmT1E3_TituloOndeParouEStatus", () => {
    // Act
    const rotulo = rotuloDoCardDoInicio("Ruptura", serie({ temporada: 1, episodio: 3 }), "Assistindo · desde 12 de novembro");

    // Assert
    expect(rotulo).toBe("Ruptura, Último visto: T1 E3, Próximo: T1 E4, Assistindo · desde 12 de novembro");
  });

  it("rotuloDoCardDoInicio_Jogo_TituloEStatus", () => {
    // Act
    const rotulo = rotuloDoCardDoInicio("Hollow Knight", null, "Jogando · desde 3 de outubro");

    // Assert
    expect(rotulo).toBe("Hollow Knight, Jogando · desde 3 de outubro");
  });
});
