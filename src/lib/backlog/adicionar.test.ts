import { describe, expect, it } from "vitest";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { itemParaGravar, resultadoDeAdicionar, type ResultadoDeAdicionar } from "./adicionar";

const DUNA_LIVRO: ResultadoDaBusca = {
  id: "ol-OL893415W",
  midia: "livro",
  titulo: "Duna",
  tituloOriginal: "Dune",
  ano: 1965,
  autoria: "Frank Herbert",
  capa: "https://covers.openlibrary.org/b/id/12345-M.jpg",
  nota: 4.3,
};

describe("itemParaGravar", () => {
  it("itemParaGravar_LivroDuna_CopiaOsDadosDaCapaSemANota", () => {
    // Act
    const item = itemParaGravar(DUNA_LIVRO);

    // Assert: a nota do público muda com o tempo e não é do backlog
    expect(item).toEqual({
      id_na_fonte: "ol-OL893415W",
      midia: "livro",
      titulo: "Duna",
      titulo_original: "Dune",
      ano: 1965,
      autoria: "Frank Herbert",
      capa: "https://covers.openlibrary.org/b/id/12345-M.jpg",
    });
  });

  it.each([
    [300, 300],
    [301, 300],
  ])("itemParaGravar_TituloDe%iLetras_GravaAte%i", (tamanho, gravado) => {
    // Arrange: o banco recusa textos com mais de 300 letras; cortar é melhor que não adicionar
    const resultado = { ...DUNA_LIVRO, titulo: "a".repeat(tamanho), autoria: "b".repeat(tamanho), tituloOriginal: "c".repeat(tamanho) };

    // Act
    const item = itemParaGravar(resultado);

    // Assert
    expect([item.titulo.length, item.autoria?.length, item.titulo_original?.length]).toEqual([gravado, gravado, gravado]);
  });
});

describe("resultadoDeAdicionar", () => {
  it.each<[{ code?: string } | null, ResultadoDeAdicionar]>([
    [null, "adicionado"],
    [{ code: "23505" }, "ja_estava"],
    [{ code: "23514" }, "falhou"],
    [{ code: "42501" }, "falhou"],
    [{}, "falhou"],
  ])("resultadoDeAdicionar_%j_%s", (erro, esperado) => {
    // Act
    const resultado = resultadoDeAdicionar(erro);

    // Assert
    expect(resultado).toBe(esperado);
  });
});
