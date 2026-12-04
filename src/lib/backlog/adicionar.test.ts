import { describe, expect, it } from "vitest";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { itemParaGravar } from "./adicionar";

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
});
