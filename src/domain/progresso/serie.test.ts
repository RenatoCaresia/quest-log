import { describe, expect, it } from "vitest";
import { episodiosValidos, episodiosVistos, episodioValido, maisUmEpisodio, type Episodio } from "./serie";

// Uma série com 2 temporadas, de 10 e 8 episódios, como no Gherkin.
const SERIE = [10, 8];

// Critérios em docs/features/ql-10-progresso.feature ("Valores-limite do episódio").
describe("episodioValido", () => {
  it.each([
    [0, 1, false],
    [1, 0, false],
    [1, 1, true],
    [1, 10, true],
    [1, 11, false],
    [2, 7, true],
    [2, 8, true],
    [2, 9, false],
    [3, 1, false],
    // Número quebrado ou negativo não existe
    [1.5, 1, false],
    [1, 2.5, false],
    [-1, 1, false],
  ])("episodioValido_T%sE%s_%s", (temporada, episodio, esperado) => {
    // Act
    const valido = episodioValido({ temporada, episodio }, SERIE);

    // Assert
    expect(valido).toBe(esperado);
  });
});

const em = (temporada: number, episodio: number): Episodio => ({ temporada, episodio });

// Critérios em docs/features/ql-10-progresso.feature ("a série avança episódio a episódio").
describe("maisUmEpisodio", () => {
  it.each<[string, Episodio | null, readonly number[], Episodio | null]>([
    ["SemProgresso_OPrimeiroDaSerie", null, [10, 8], em(1, 1)],
    ["NoMeioDaTemporada_OSeguinte", em(2, 5), [10, 10, 10], em(2, 6)],
    ["NoUltimoDaTemporada_OPrimeiroDaProxima", em(2, 10), [10, 10, 10], em(3, 1)],
    ["NoPenultimoDaSerie_OUltimo", em(2, 7), [10, 8], em(2, 8)],
    ["NoUltimoDaSerie_NaoHaMais", em(2, 8), [10, 8], null],
    ["TemporadaDeUmEpisodio_PulaParaAProxima", em(1, 1), [1, 5], em(2, 1)],
  ])("maisUmEpisodio_%s", (_cenario, onde, episodios, esperado) => {
    // Act
    const seguinte = maisUmEpisodio(onde, episodios);

    // Assert
    expect(seguinte).toEqual(esperado);
  });
});

// Critérios em docs/features/ql-10-progresso.feature ("A barra da série conta os episódios" e
// "Episódios vistos").
describe("episodiosVistos", () => {
  it.each<[string, Episodio | null, readonly number[], number]>([
    ["SemProgresso_Nenhum", null, [10, 8], 0],
    ["NoPrimeiro_Um", em(1, 1), [10, 8], 1],
    ["NoUltimoDaPrimeiraTemporada_Dez", em(1, 10), [10, 8], 10],
    ["EmT2E5_AsDezDaPrimeiraMaisCinco", em(2, 5), [10, 8], 15],
    ["NoUltimoDaSerie_Todos", em(2, 8), [10, 8], 18],
    ["EmT3E4_AsDuasPrimeirasMaisQuatro", em(3, 4), [10, 12, 6], 26],
  ])("episodiosVistos_%s", (_cenario, onde, episodios, esperado) => {
    // Act
    const vistos = episodiosVistos(onde, episodios);

    // Assert
    expect(vistos).toBe(esperado);
  });
});

// Critérios em docs/regras-do-jogo.md (a trava da série, decidida em 07/12/2026): os números
// do TMDB valem de 1 a 200 temporadas, cada uma de 1 a 10.000 episódios.
describe("episodiosValidos", () => {
  it.each<[string, number[], boolean]>([
    ["DuasTemporadas_Valem", [10, 8], true],
    ["UmaTemporadaDeUmEpisodio_Valem", [1], true],
    ["SemTemporadas_NaoValem", [], false],
    ["TemporadaSemEpisodios_NaoValem", [10, 0], false],
    ["TemporadaDe10000Episodios_Valem", [10_000], true],
    ["TemporadaDe10001Episodios_NaoValem", [10_001], false],
    ["199Temporadas_Valem", Array(199).fill(1), true],
    ["200Temporadas_Valem", Array(200).fill(1), true],
    ["201Temporadas_NaoValem", Array(201).fill(1), false],
    ["NumeroQuebrado_NaoValem", [10, 2.5], false],
  ])("episodiosValidos_%s", (_cenario, episodios, esperado) => {
    // Act
    const validos = episodiosValidos(episodios);

    // Assert
    expect(validos).toBe(esperado);
  });
});
