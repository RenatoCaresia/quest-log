import { describe, expect, it, vi } from "vitest";
import { buscar, type Fontes } from "./buscar";
import type { Midia, ResultadoDaBusca } from "./resultado";

/** Um resultado só com o que importa para o teste; o resto fica vazio. */
function resultado(id: string, midia: Midia, extra: Partial<ResultadoDaBusca> = {}): ResultadoDaBusca {
  return { id, midia, titulo: id, tituloOriginal: null, ano: null, autoria: null, capa: null, nota: null, ...extra };
}

/** Fontes de mentira: cada uma devolve o que o teste mandar, ou nada. */
function fontesDeMentira(respostas: Partial<Record<keyof Fontes, ResultadoDaBusca[]>> = {}): Fontes {
  return {
    filmes: vi.fn().mockResolvedValue(respostas.filmes ?? []),
    series: vi.fn().mockResolvedValue(respostas.series ?? []),
    jogos: vi.fn().mockResolvedValue(respostas.jogos ?? []),
    livros: vi.fn().mockResolvedValue(respostas.livros ?? []),
  };
}

// Critérios em docs/features/ql-02-busca.feature.
describe("buscar", () => {
  it("buscar_QuatroFontes_ResultadosIntercalados", async () => {
    // Arrange
    const fontes = fontesDeMentira({
      filmes: [resultado("f1", "filme"), resultado("f2", "filme")],
      series: [resultado("s1", "serie")],
      jogos: [resultado("j1", "jogo")],
      livros: [resultado("l1", "livro"), resultado("l2", "livro")],
    });

    // Act
    const resposta = await buscar("duna", fontes);

    // Assert
    expect(resposta.resultados.map((r) => r.id)).toEqual(["f1", "s1", "j1", "l1", "f2", "l2"]);
  });

  it("buscar_UmaLetra_NaoChamaAsFontes", async () => {
    // Arrange
    const fontes = fontesDeMentira({ filmes: [resultado("f1", "filme")] });

    // Act
    const resposta = await buscar("d", fontes);

    // Assert
    expect(resposta.resultados).toEqual([]);
    expect(fontes.filmes).not.toHaveBeenCalled();
  });

  it("buscar_JogosForaDoAr_OutrosResultadosEAviso", async () => {
    // Arrange: o IGDB responde com erro
    const fontes = fontesDeMentira({ filmes: [resultado("f1", "filme")], livros: [resultado("l1", "livro")] });
    fontes.jogos = vi.fn().mockRejectedValue(new Error("o IGDB respondeu HTTP 500"));

    // Act
    const resposta = await buscar("duna", fontes);

    // Assert
    expect(resposta).toEqual({
      resultados: [resultado("f1", "filme"), resultado("l1", "livro")],
      foraDoAr: ["jogo"],
    });
  });

  it("buscar_TermoComSinais_LivrosRecebemTermoLimpo", async () => {
    // Arrange
    const fontes = fontesDeMentira();

    // Act
    await buscar("duna: messias", fontes);

    // Assert: a Open Library leria ":" como campo da consulta
    expect(fontes.livros).toHaveBeenCalledWith("duna messias");
    expect(fontes.filmes).toHaveBeenCalledWith("duna: messias");
  });

  it("buscar_FilmeComTituloOriginal_JogosTambemPeloOriginal", async () => {
    // Arrange: o IGDB não acha "duna", mas acha "Dune"
    const fontes = fontesDeMentira({ filmes: [resultado("f1", "filme", { tituloOriginal: "Dune" })] });
    fontes.jogos = vi.fn().mockImplementation(async (termo: string) =>
      termo === "Dune" ? [resultado("j1", "jogo")] : [],
    );

    // Act
    const resposta = await buscar("duna", fontes);

    // Assert
    expect(fontes.jogos).toHaveBeenCalledWith("Dune");
    expect(resposta.resultados.map((r) => r.id)).toEqual(["f1", "j1"]);
  });

  it("buscar_SemFilmeComSerie_JogosPeloOriginalDaSerie", async () => {
    // Arrange: nenhum filme, e a primeira série tem título original
    const fontes = fontesDeMentira({ series: [resultado("s1", "serie", { tituloOriginal: "Dune: Prophecy" })] });

    // Act
    await buscar("duna profecia", fontes);

    // Assert
    expect(fontes.jogos).toHaveBeenCalledWith("Dune: Prophecy");
  });

  it("buscar_JogoNasDuasBuscas_ApareceUmaVezSo", async () => {
    // Arrange: o mesmo jogo volta pelo termo e pelo título original
    const fontes = fontesDeMentira({ filmes: [resultado("f1", "filme", { tituloOriginal: "Dune" })] });
    fontes.jogos = vi.fn().mockImplementation(async (termo: string) =>
      termo === "Dune" ? [resultado("j1", "jogo"), resultado("j2", "jogo")] : [resultado("j1", "jogo")],
    );

    // Act
    const resposta = await buscar("duna", fontes);

    // Assert
    expect(resposta.resultados.map((r) => r.id)).toEqual(["f1", "j1", "j2"]);
  });

  it("buscar_DuasBuscasDeJogosCheias_NoMaximoDez", async () => {
    // Arrange: 6 jogos por cada busca, todos diferentes
    const seis = (prefixo: string) => Array.from({ length: 6 }, (_, i) => resultado(`${prefixo}${i}`, "jogo"));
    const fontes = fontesDeMentira({ filmes: [resultado("f1", "filme", { tituloOriginal: "Dune" })] });
    fontes.jogos = vi.fn().mockImplementation(async (termo: string) => seis(termo === "Dune" ? "en" : "pt"));

    // Act
    const resposta = await buscar("duna", fontes);

    // Assert: o limite por fonte vale para os jogos somados
    expect(resposta.resultados.filter((r) => r.midia === "jogo")).toHaveLength(10);
  });

  it("buscar_BuscaPeloOriginalFalha_JogosNaoFicamForaDoAr", async () => {
    // Arrange: a busca pelo termo responde; a busca a mais, pelo original, falha
    const fontes = fontesDeMentira({ filmes: [resultado("f1", "filme", { tituloOriginal: "Dune" })] });
    fontes.jogos = vi.fn().mockImplementation(async (termo: string) => {
      if (termo === "Dune") throw new Error("o IGDB demorou mais de 5 s");
      return [resultado("j1", "jogo")];
    });

    // Act
    const resposta = await buscar("duna", fontes);

    // Assert: a busca a mais é um bônus; se falhar, fica o que já veio
    expect(resposta).toEqual({ resultados: [resultado("f1", "filme", { tituloOriginal: "Dune" }), resultado("j1", "jogo")], foraDoAr: [] });
  });

  it("buscar_TermoIgualAoOriginal_JogosBuscadosUmaVezSo", async () => {
    // Arrange: a pessoa já digitou o título original
    const fontes = fontesDeMentira({ filmes: [resultado("f1", "filme", { tituloOriginal: "Dune" })] });

    // Act
    await buscar("dune", fontes);

    // Assert: o IGDB aceita 4 pedidos por segundo; não gastamos um à toa
    expect(fontes.jogos).toHaveBeenCalledTimes(1);
  });

  it("buscar_TodasAsFontesForaDoAr_SemResultadosEQuatroAvisos", async () => {
    // Arrange
    const erro = vi.fn().mockRejectedValue(new Error("sem rede"));
    const fontes: Fontes = { filmes: erro, series: erro, jogos: erro, livros: erro };

    // Act
    const resposta = await buscar("duna", fontes);

    // Assert
    expect(resposta).toEqual({ resultados: [], foraDoAr: ["filme", "serie", "jogo", "livro"] });
  });

  it("buscar_LivrosDemorando_JogosPeloOriginalNaoEsperam", async () => {
    // Arrange: a Open Library só responde quando o teste mandar
    let responderLivros: (livros: ResultadoDaBusca[]) => void = () => {};
    const fontes = fontesDeMentira({ filmes: [resultado("f1", "filme", { tituloOriginal: "Dune" })] });
    fontes.livros = vi.fn().mockImplementation(() => new Promise((resolver) => (responderLivros = resolver)));

    // Act: a busca começa, e deixamos os filmes e as séries responderem
    const busca = buscar("duna", fontes);
    await new Promise((pronto) => setTimeout(pronto, 0));

    // Assert: a busca a mais de jogos já saiu, mesmo com os livros pendentes
    expect(fontes.jogos).toHaveBeenCalledWith("Dune");
    responderLivros([]);
    await busca;
  });
});
