import { describe, expect, it } from "vitest";
import { barraDoProgresso, type ProgressoDoItem } from "./progresso";

const livro = (pagina: number | null, totalDePaginas: number | null): ProgressoDoItem => ({ midia: "livro", pagina, totalDePaginas });
const serie = (temporada: number | null, episodio: number, episodios: number[]): ProgressoDoItem => ({
  midia: "serie",
  onde: temporada === null ? null : { temporada, episodio },
  episodios,
});

// Critérios em docs/features/ql-10-progresso.feature ("Registrar a página" e "A barra da
// série conta os episódios").
describe("barraDoProgresso", () => {
  it.each<[string, ProgressoDoItem, number | null]>([
    ["LivroNaPagina120De352_34", livro(120, 352), 34],
    ["LivroNaPagina1De352_0", livro(1, 352), 0],
    ["LivroNaPagina351De352_99", livro(351, 352), 99],
    ["LivroNaPagina352De352_100", livro(352, 352), 100],
    ["LivroSemProgresso_0", livro(null, 352), 0],
    ["LivroSemOTotal_SemBarra", livro(40, null), null],
    ["SerieEmT2E5De10E8_83", serie(2, 5, [10, 8]), 83],
    ["SerieNoUltimoEpisodio_100", serie(2, 8, [10, 8]), 100],
    ["SerieSemProgresso_0", serie(null, 0, [10, 8]), 0],
  ])("barraDoProgresso_%s", (_cenario, progresso, esperado) => {
    // Act
    const barra = barraDoProgresso(progresso);

    // Assert
    expect(barra).toBe(esperado);
  });
});
