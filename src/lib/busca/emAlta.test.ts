import { describe, expect, it, vi } from "vitest";
import { verEmAlta, type FontesDoEmAlta } from "./emAlta";
import type { Midia, ResultadoDaBusca } from "./resultado";

/** Um resultado só com o que importa para o teste; o resto fica vazio. */
function resultado(id: string, midia: Midia): ResultadoDaBusca {
  return { id, midia, titulo: id, tituloOriginal: null, ano: null, autoria: null, capa: null, nota: null };
}

/** Fontes de mentira: cada uma devolve o que o teste mandar, ou nada. */
function fontesDeMentira(respostas: Partial<Record<keyof FontesDoEmAlta, ResultadoDaBusca[]>> = {}): FontesDoEmAlta {
  return {
    filmes: vi.fn().mockResolvedValue(respostas.filmes ?? []),
    series: vi.fn().mockResolvedValue(respostas.series ?? []),
    jogos: vi.fn().mockResolvedValue(respostas.jogos ?? []),
    livros: vi.fn().mockResolvedValue(respostas.livros ?? []),
  };
}

// Critérios em docs/features/ql-11-em-alta.feature.
describe("verEmAlta", () => {
  it("verEmAlta_QuatroFontes_UmaFileiraPorMidiaNaOrdem", async () => {
    // Arrange: as fontes respondem fora de ordem, mas as fileiras seguem filmes, séries, jogos e livros
    const fontes = fontesDeMentira({
      livros: [resultado("l1", "livro")],
      filmes: [resultado("f1", "filme"), resultado("f2", "filme")],
      jogos: [resultado("j1", "jogo")],
      series: [resultado("s1", "serie")],
    });

    // Act
    const resposta = await verEmAlta(fontes);

    // Assert
    expect(resposta).toEqual({
      fileiras: [
        { midia: "filme", resultados: [resultado("f1", "filme"), resultado("f2", "filme")] },
        { midia: "serie", resultados: [resultado("s1", "serie")] },
        { midia: "jogo", resultados: [resultado("j1", "jogo")] },
        { midia: "livro", resultados: [resultado("l1", "livro")] },
      ],
      foraDoAr: [],
    });
  });

  it("verEmAlta_TmdbForaDoAr_AvisoNoLugarDeFilmesESeries", async () => {
    // Arrange
    const fontes = fontesDeMentira({ jogos: [resultado("j1", "jogo")], livros: [resultado("l1", "livro")] });
    fontes.filmes = vi.fn().mockRejectedValue(new Error("api.themoviedb.org respondeu HTTP 500"));
    fontes.series = vi.fn().mockRejectedValue(new Error("api.themoviedb.org respondeu HTTP 500"));

    // Act
    const resposta = verEmAlta(fontes);

    // Assert: a falha vira aviso, e não um erro na tela
    await expect(resposta).resolves.toEqual({
      fileiras: [
        { midia: "jogo", resultados: [resultado("j1", "jogo")] },
        { midia: "livro", resultados: [resultado("l1", "livro")] },
      ],
      foraDoAr: ["filme", "serie"],
    });
  });

  it("verEmAlta_OpenLibrarySemNenhumLivro_SemFileiraESemAviso", async () => {
    // Arrange
    const fontes = fontesDeMentira({
      filmes: [resultado("f1", "filme")],
      series: [resultado("s1", "serie")],
      jogos: [resultado("j1", "jogo")],
      livros: [],
    });

    // Act
    const resposta = await verEmAlta(fontes);

    // Assert
    expect({ midias: resposta.fileiras.map((fileira) => fileira.midia), foraDoAr: resposta.foraDoAr }).toEqual({
      midias: ["filme", "serie", "jogo"],
      foraDoAr: [],
    });
  });
});
