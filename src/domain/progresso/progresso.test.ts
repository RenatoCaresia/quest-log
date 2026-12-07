import { describe, expect, it } from "vitest";
import type { StatusDoItem } from "@/domain/backlog/status";
import { barraDoProgresso, chegouAoFim, progressoNoStatus, type ProgressoDoItem } from "./progresso";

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

// Critérios em docs/features/ql-10-progresso.feature ("chegar ao fim só sugere concluir").
describe("chegouAoFim", () => {
  it.each<[string, ProgressoDoItem, boolean]>([
    ["LivroNaUltimaPagina_Sim", livro(352, 352), true],
    ["LivroNaPenultimaPagina_Nao", livro(351, 352), false],
    ["LivroSemProgresso_Nao", livro(null, 352), false],
    ["LivroSemOTotal_Nao", livro(10_000, null), false],
    ["SerieNoUltimoEpisodio_Sim", serie(2, 8, [10, 8]), true],
    ["SerieNoPenultimoEpisodio_Nao", serie(2, 7, [10, 8]), false],
    ["SerieNoUltimoDeOutraTemporada_Nao", serie(1, 10, [10, 8]), false],
    ["SerieSemProgresso_Nao", serie(null, 0, [10, 8]), false],
  ])("chegouAoFim_%s", (_cenario, progresso, esperado) => {
    // Act
    const chegou = chegouAoFim(progresso);

    // Assert
    expect(chegou).toBe(esperado);
  });
});

// Critérios em docs/features/ql-10-progresso.feature ("o progresso se registra com o item em andamento").
describe("progressoNoStatus", () => {
  it.each<[StatusDoItem, ReturnType<typeof progressoNoStatus>]>([
    ["em_andamento", "muda"],
    ["pausado", "so_mostra"],
    ["abandonado", "so_mostra"],
    ["quero", "escondido"],
    ["concluido", "escondido"],
  ])("progressoNoStatus_%s_%s", (status, esperado) => {
    // Act
    const faz = progressoNoStatus(status);

    // Assert
    expect(faz).toBe(esperado);
  });
});
