import { describe, expect, it } from "vitest";
import type { NumerosDeQuemEntrou } from "./servidor";
import { cartoesDasMidias, cartoesDoProgresso, linhasDosStatus } from "./tela";

// Os números do Perfil, como no Gherkin: docs/features/ql-08-inicio-e-perfil.feature.
const zerada = { noBacklog: 0, concluidos: 0, concluidosNoAno: 0, media: null };

const NUMEROS: NumerosDeQuemEntrou = {
  ano: 2026,
  midias: {
    filme: { noBacklog: 20, concluidos: 15, concluidosNoAno: 6, media: 3.8 },
    serie: { noBacklog: 8, concluidos: 3, concluidosNoAno: 1, media: null },
    jogo: { noBacklog: 6, concluidos: 2, concluidosNoAno: 2, media: 5 },
    livro: { noBacklog: 8, concluidos: 4, concluidosNoAno: 3, media: 3.8 },
  },
  status: { quero: 8, em_andamento: 7, pausado: 1, abandonado: 2, concluido: 24 },
  progresso: { noAno: { paginas: 1830, episodios: 64 }, desdeSempre: { paginas: 2400, episodios: 120 } },
};

describe("cartoesDasMidias", () => {
  it("cartoesDasMidias_NumerosDoGherkin_FilmesSeriesLivrosEJogosNessaOrdem", () => {
    // Act
    const cartoes = cartoesDasMidias(NUMEROS);

    // Assert
    expect(cartoes.map((cartao) => cartao.nome)).toEqual(["Filmes", "Séries", "Livros", "Jogos"]);
  });

  it("cartoesDasMidias_FilmesComMedia_OLeitorDeTelaOuveAFraseInteira", () => {
    // Act
    const [filmes] = cartoesDasMidias(NUMEROS);

    // Assert
    expect(filmes).toEqual({
      midia: "filme",
      nome: "Filmes",
      total: "20",
      legenda: "15 concluídos · 6 em 2026",
      media: "3,8",
      falado: "Filmes: 20 no backlog, 15 concluídos, 6 em 2026, nota 3,8",
    });
  });

  it.each([
    ["serie", null, "Séries: 8 no backlog, 3 concluídos, 1 em 2026, sem nota"],
    ["jogo", "5,0", "Jogos: 6 no backlog, 2 concluídos, 2 em 2026, nota 5,0"],
  ] as const)("cartoesDasMidias_%s_AMediaComUmaCasaOuSemNota", (midia, media, falado) => {
    // Act
    const cartao = cartoesDasMidias(NUMEROS).find((cada) => cada.midia === midia)!;

    // Assert
    expect(cartao.media).toBe(media);
    expect(cartao.falado).toBe(falado);
  });

  it.each([
    [0, "0 concluídos · 0 em 2026"],
    [1, "1 concluído · 0 em 2026"],
    [2, "2 concluídos · 0 em 2026"],
  ])("cartoesDasMidias_%iConcluidos_OSingularSoNoUm", (concluidos, legenda) => {
    // Arrange
    const numeros = { ano: 2026, midias: { filme: { ...zerada, concluidos }, serie: zerada, jogo: zerada, livro: zerada } };

    // Act
    const [filmes] = cartoesDasMidias(numeros);

    // Assert
    expect(filmes.legenda).toBe(legenda);
  });

  it("cartoesDasMidias_MilTitulos_ComOPontoDoMilhar", () => {
    // Arrange
    const numeros = { ano: 2026, midias: { filme: { ...zerada, noBacklog: 1200 }, serie: zerada, jogo: zerada, livro: zerada } };

    // Act
    const [filmes] = cartoesDasMidias(numeros);

    // Assert
    expect(filmes.total).toBe("1.200");
  });
});

describe("linhasDosStatus", () => {
  it("linhasDosStatus_NumerosDoGherkin_DoQueroAoConcluido", () => {
    // Act
    const linhas = linhasDosStatus(NUMEROS.status);

    // Assert
    expect(linhas).toEqual([
      { nome: "Quero", total: "8" },
      { nome: "Em andamento", total: "7" },
      { nome: "Pausado", total: "1" },
      { nome: "Abandonado", total: "2" },
      { nome: "Concluído", total: "24" },
    ]);
  });
});

describe("cartoesDoProgresso", () => {
  it("cartoesDoProgresso_NumerosDoGherkin_DesdeSempreComOAno", () => {
    // Act
    const cartoes = cartoesDoProgresso(NUMEROS);

    // Assert
    expect(cartoes).toEqual([
      { total: "2.400", nome: "páginas lidas", noAno: "1.830 em 2026" },
      { total: "120", nome: "episódios vistos", noAno: "64 em 2026" },
    ]);
  });

  it.each([
    [0, "páginas lidas", "episódios vistos"],
    [1, "página lida", "episódio visto"],
    [2, "páginas lidas", "episódios vistos"],
  ])("cartoesDoProgresso_%iDesdeSempre_OSingularSoNoUm", (total, paginas, episodios) => {
    // Arrange
    const numeros = { ano: 2026, progresso: { noAno: { paginas: total, episodios: total }, desdeSempre: { paginas: total, episodios: total } } };

    // Act
    const cartoes = cartoesDoProgresso(numeros);

    // Assert
    expect(cartoes.map((cartao) => cartao.nome)).toEqual([paginas, episodios]);
  });
});
