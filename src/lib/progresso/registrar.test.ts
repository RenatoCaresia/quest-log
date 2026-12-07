import { describe, expect, it } from "vitest";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { episodiosDaSerie, faltamOsNumeros, numerosQueCabem } from "./registrar";

const livro = (pagina: number | null, totalDePaginas: number | null): ProgressoDoItem => ({ midia: "livro", pagina, totalDePaginas });
const serie = (episodios: number[]): ProgressoDoItem => ({ midia: "serie", onde: null, episodios });

// Critérios em docs/features/ql-10-progresso.feature ("o total de páginas vem da Open Library").
describe("faltamOsNumeros", () => {
  it.each<[string, ProgressoDoItem | null, boolean]>([
    ["LivroSemOTotal_Faltam", livro(null, null), true],
    ["LivroComOTotal_NaoFaltam", livro(null, 352), false],
    ["SerieSemOsEpisodios_Faltam", serie([]), true],
    ["SerieComOsEpisodios_NaoFaltam", serie([10, 8]), false],
    ["FilmeOuJogo_NaoFaltam", null, false],
  ])("faltamOsNumeros_%s", (_cenario, progresso, esperado) => {
    // Act
    const faltam = faltamOsNumeros(progresso);

    // Assert
    expect(faltam).toBe(esperado);
  });
});

describe("numerosQueCabem", () => {
  it.each<[string, ProgressoDoItem | null, Parameters<typeof numerosQueCabem>[1], ReturnType<typeof numerosQueCabem>]>([
    ["TotalDaFonteSemPagina_Cabe", livro(null, null), { total_de_paginas: 352 }, { total_de_paginas: 352 }],
    ["TotalDaFonteIgualAPagina_Cabe", livro(352, null), { total_de_paginas: 352 }, { total_de_paginas: 352 }],
    // Valores-limite: a pessoa já está numa página depois do total da fonte, numa edição maior
    ["TotalDaFonteUmaAbaixoDaPagina_FicaDeFora", livro(353, null), { total_de_paginas: 352 }, null],
    ["EpisodiosDaFonte_Cabem", serie([]), { episodios_por_temporada: [6, 8] }, { episodios_por_temporada: [6, 8] }],
    ["SemNumerosNaFonte_Nada", livro(null, null), null, null],
    ["FilmeOuJogo_Nada", null, { total_de_paginas: 352 }, null],
  ])("numerosQueCabem_%s", (_cenario, progresso, numeros, esperado) => {
    // Act
    const cabem = numerosQueCabem(progresso, numeros);

    // Assert
    expect(cabem).toEqual(esperado);
  });
});

describe("episodiosDaSerie", () => {
  it.each<[string, ProgressoDoItem | null, Parameters<typeof episodiosDaSerie>[1], number[]]>([
    ["SerieComOsEpisodios_OsDela", serie([10, 8]), { episodios_por_temporada: [6, 8] }, [10, 8]],
    ["SerieSemOsEpisodios_OsDaFonte", serie([]), { episodios_por_temporada: [6, 8] }, [6, 8]],
    ["SerieSemOsEpisodiosEFonteSemNumeros_Nenhum", serie([]), null, []],
    ["Livro_Nenhum", livro(10, 352), null, []],
  ])("episodiosDaSerie_%s", (_cenario, progresso, numeros, esperado) => {
    // Act
    const episodios = episodiosDaSerie(progresso, numeros);

    // Assert
    expect(episodios).toEqual(esperado);
  });
});
