import { describe, expect, it } from "vitest";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { camposParaVoltar, episodiosDaSerie, faltamOsNumeros, numerosQueCabem, progressoDeQuemComeca } from "./registrar";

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

// O Desfazer da ficha (decidido em 08/12/2026): volta ao progresso de antes do último registro.
// A ação é um endpoint público, então o progresso de antes é conferido como qualquer outro.
describe("camposParaVoltar", () => {
  const serieEm = (onde: { temporada: number; episodio: number } | null, episodios = [10, 8]): ProgressoDoItem => ({
    midia: "serie",
    onde,
    episodios,
  });

  it.each<[string, ProgressoDoItem | null, ProgressoDoItem, ReturnType<typeof camposParaVoltar>]>([
    ["LivroParaAPagina120_APaginaEOTotal", livro(150, 605), livro(120, 605), { pagina: 120, total_de_paginas: 605 }],
    ["LivroParaNenhumaPagina_ApagaAPagina", livro(40, 605), livro(null, 605), { pagina: null, total_de_paginas: 605 }],
    ["LivroParaOTotalDeAntes_VoltaOTotal", livro(120, 410), livro(120, 352), { pagina: 120, total_de_paginas: 352 }],
    ["LivroSemOTotal_SoAPagina", livro(80, null), livro(40, null), { pagina: 40, total_de_paginas: null }],
    ["SerieParaT1E3_OEpisodio", serieEm({ temporada: 1, episodio: 4 }), serieEm({ temporada: 1, episodio: 3 }), { temporada: 1, episodio: 3 }],
    ["SerieParaNenhumEpisodio_ApagaOEpisodio", serieEm({ temporada: 1, episodio: 1 }), serieEm(null), { temporada: null, episodio: null }],
    // Sem os episódios do TMDB, a tela não sabe se o episódio existe; o banco ainda confere.
    ["SerieSemOsEpisodios_OEpisodio", serieEm({ temporada: 3, episodio: 4 }, []), serieEm({ temporada: 3, episodio: 3 }, []), { temporada: 3, episodio: 3 }],
  ])("camposParaVoltar_%s", (_cenario, atual, antes, esperado) => {
    // Act
    const campos = camposParaVoltar(atual, antes);

    // Assert
    expect(campos).toEqual(esperado);
  });

  // Valores-limite e o que chega por fora da tela: tudo é recusado (null), sem gravar.
  it.each<[string, ProgressoDoItem | null, ProgressoDoItem]>([
    ["LivroPagina0", livro(120, 352), livro(0, 352)],
    ["LivroPaginaUmaAcimaDoTotal", livro(120, 352), livro(353, 352)],
    ["LivroTotal10001", livro(120, 352), livro(120, 10_001)],
    ["LivroPaginaQuebrada", livro(120, 352), livro(1.5, 352)],
    ["SerieEpisodioQueNaoExiste", serieEm({ temporada: 1, episodio: 4 }), serieEm({ temporada: 1, episodio: 11 })],
    ["SerieTemporada0SemOsEpisodios", serieEm({ temporada: 1, episodio: 4 }, []), serieEm({ temporada: 0, episodio: 1 }, [])],
    ["OutraMidia", livro(120, 352), serieEm({ temporada: 1, episodio: 3 })],
    ["FilmeOuJogo", null, livro(120, 352)],
  ])("camposParaVoltar_%s_Recusa", (_cenario, atual, antes) => {
    // Act
    const campos = camposParaVoltar(atual, antes);

    // Assert
    expect(campos).toBeNull();
  });
});

// Quem adiciona já como "Lendo" ou "Assistindo" (docs/features/ql-03-adicionar.feature).
describe("progressoDeQuemComeca", () => {
  it.each([
    ["livro", { midia: "livro", pagina: null, totalDePaginas: null }],
    ["serie", { midia: "serie", onde: null, episodios: [] }],
    ["filme", null],
    ["jogo", null],
  ] as const)("progressoDeQuemComeca_%s_NadaAinda", (midia, esperado) => {
    // Act
    const progresso = progressoDeQuemComeca(midia);

    // Assert
    expect(progresso).toEqual(esperado);
  });
});
