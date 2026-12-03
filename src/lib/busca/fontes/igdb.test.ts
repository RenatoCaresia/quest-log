import { describe, expect, it } from "vitest";
import jogosHollowKnight from "../../../../tests/fixtures/igdb/jogos-hollow-knight.json";
import { converterJogosDoIgdb } from "./igdb";

// As respostas reais estão em tests/fixtures/igdb (gravadas com npm run respostas:gravar).
describe("converterJogosDoIgdb", () => {
  it("converterJogosDoIgdb_HollowKnight_ViraUmResultadoCompleto", () => {
    // Arrange: o segundo jogo da resposta é o Hollow Knight original, da Team Cherry
    const jogos = jogosHollowKnight;

    // Act
    const segundo = converterJogosDoIgdb(jogos)[1];

    // Assert
    expect(segundo).toEqual({
      id: "igdb-14593",
      midia: "jogo",
      titulo: "Hollow Knight",
      tituloOriginal: null,
      ano: 2017,
      autoria: "Team Cherry",
      capa: "https://images.igdb.com/igdb/image/upload/t_cover_big/cobfzp.jpg",
      nota: 4.6,
    });
  });
});
