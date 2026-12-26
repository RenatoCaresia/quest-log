import { describe, expect, it } from "vitest";
import { textoDoLink, type ObraDoLink } from "./link";

// Regra "o link diz qual é a obra" em docs/features/ql-09-compartilhar.feature.
const obra = (dados: Partial<ObraDoLink>): ObraDoLink => ({ titulo: "Interestelar", ano: 2014, midia: "filme", autoria: null, ...dados });
const CONVITE = " Veja as avaliações e guarde no seu backlog do Quest Log.";

describe("textoDoLink", () => {
  it.each([
    [obra({}), "Interestelar (2014)", "Filme."],
    [obra({ midia: "serie", titulo: "Breaking Bad", ano: 2008 }), "Breaking Bad (2008)", "Série."],
    [obra({ midia: "jogo", titulo: "The Witcher 3", ano: 2015, autoria: "CD Projekt" }), "The Witcher 3 (2015)", "Jogo."],
    [obra({ midia: "livro", titulo: "O Hobbit", ano: 1937, autoria: "J. R. R. Tolkien" }), "O Hobbit (1937)", "Livro de J. R. R. Tolkien."],
    [obra({ midia: "livro", titulo: "Beowulf", ano: null }), "Beowulf", "Livro."],
  ])("textoDoLink_%o_OTituloEAMidia", (dada, titulo, comeco) => {
    expect(textoDoLink(dada)).toEqual({ titulo, descricao: comeco + CONVITE });
  });

  it("textoDoLink_SemAObra_SoOQuestLog", () => {
    expect(textoDoLink(null)).toEqual({ titulo: "Quest Log", descricao: "Avaliações de filmes, séries, jogos e livros." });
  });
});
