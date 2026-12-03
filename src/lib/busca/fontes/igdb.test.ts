import { describe, expect, it } from "vitest";
import jogosDune from "../../../../tests/fixtures/igdb/jogos-dune.json";
import jogosHollowKnight from "../../../../tests/fixtures/igdb/jogos-hollow-knight.json";
import jogosVazia from "../../../../tests/fixtures/igdb/jogos-vazia.json";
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

  it("converterJogosDoIgdb_SemEstudioSemNota_CamposVazios", () => {
    // Arrange: o primeiro jogo da resposta não tem estúdio nem nota
    const jogos = jogosHollowKnight;

    // Act
    const resultados = () => converterJogosDoIgdb(jogos);

    // Assert
    expect(resultados()[0]).toMatchObject({ titulo: "Hollow Knight", autoria: null, nota: null });
  });

  it("converterJogosDoIgdb_DuneSemData_AnoVazio", () => {
    // Arrange: um dos jogos "Dune" da resposta real não tem data de lançamento
    const jogos = jogosDune;

    // Act
    const semData = converterJogosDoIgdb(jogos).find((jogo) => jogo.id === "igdb-282716");

    // Assert
    expect(semData).toMatchObject({ titulo: "Dune", ano: null });
  });

  it("converterJogosDoIgdb_RespostaVazia_NenhumResultado", () => {
    // Arrange
    const jogos = jogosVazia;

    // Act
    const resultados = converterJogosDoIgdb(jogos);

    // Assert
    expect(resultados).toEqual([]);
  });
});
