import { describe, expect, it } from "vitest";
import { ITENS_A_GANHAR, itensDaParte, type Parte } from "./itens";

// Regras em docs/regras-do-jogo.md, "Itens do Perfil", e docs/features/ql-13-perfil.feature, fatia 9.

const legendaDe = (parte: Parte, id: string, { ganhos = [] as string[], quests = 0 } = {}) =>
  itensDaParte(parte, ganhos, quests).find((item) => item.id === id)?.legenda;

describe("itensDaParte", () => {
  it.each<[Parte, string, string, string]>([
    ["avatar", "fita", "Chegue ao nível 3", "Nível 3"],
    ["moldura", "carretel", "Chegue ao nível 5", "Nível 5"],
    ["fundo", "locadora", "Chegue ao nível 8", "Nível 8"],
    ["moldura", "neon", "Chegue ao nível 10", "Nível 10"],
    ["avatar", "fantasma", "Chegue ao nível 12", "Nível 12"],
    ["fundo", "farol", "Chegue ao nível 15", "Nível 15"],
    ["fundo", "fora-do-ar", "Chegue ao nível 20", "Nível 20"],
    ["avatar", "foguete", "Chegue ao nível 20", "Nível 20"],
    ["moldura", "ouro", "Chegue ao nível 30", "Nível 30"],
    ["fundo", "sala-escura", "Complete uma meta de 12 filmes ou mais", "Meta de filmes"],
    ["titulo", "primeira-fila", "Complete uma meta de 12 filmes ou mais", "Meta de filmes"],
    ["fundo", "barras-de-cor", "Complete uma meta de 4 séries ou mais", "Meta de séries"],
    ["titulo", "so-mais-um-episodio", "Complete uma meta de 4 séries ou mais", "Meta de séries"],
    ["fundo", "luz-de-leitura", "Complete uma meta de 4 livros ou mais", "Meta de livros"],
    ["titulo", "rato-de-sebo", "Complete uma meta de 4 livros ou mais", "Meta de livros"],
    ["fundo", "fliperama", "Complete uma meta de 3 jogos ou mais", "Meta de jogos"],
    ["titulo", "ultima-ficha", "Complete uma meta de 3 jogos ou mais", "Meta de jogos"],
    ["moldura", "pelicula", "Complete uma quest", "Primeira quest"],
    ["avatar", "projetor", "Complete 10 quests · 4 de 10", "10 quests"],
  ])("itensDaParte_%s %s_DizOQueFaltaEDeOndeVeio", (parte, id, falta, origem) => {
    // Act
    const trancado = legendaDe(parte, id, { quests: 4 });
    const ganho = legendaDe(parte, id, { ganhos: [`${parte}:${id}`], quests: 4 });

    // Assert
    expect(trancado).toBe(falta);
    expect(ganho).toBe(origem);
  });

  it.each([
    [0, "Complete 10 quests · 0 de 10"],
    [9, "Complete 10 quests · 9 de 10"],
  ])("itensDaParte_Com%iQuests_ContaAsQueJaForam", (quests, esperado) => {
    // Act
    const legenda = legendaDe("avatar", "projetor", { quests });

    // Assert
    expect(legenda).toBe(esperado);
  });

  it("itensDaParte_ComUmGanhoNoMeio_OsGanhosVemAntesDosTrancados", () => {
    // Act
    const itens = itensDaParte("fundo", ["fundo:farol", "fundo:fliperama"], 0);

    // Assert
    expect(itens.map(({ id, ganho }) => [id, ganho])).toEqual([
      ["farol", true],
      ["fliperama", true],
      ["locadora", false],
      ["fora-do-ar", false],
      ["sala-escura", false],
      ["barras-de-cor", false],
      ["luz-de-leitura", false],
    ]);
  });

  it("itensDaParte_OMesmoNomeEmOutraParte_NaoConta", () => {
    // Act: "fita" também é um fundo livre.
    const itens = itensDaParte("avatar", ["fundo:fita"], 0);

    // Assert
    expect(itens.find((item) => item.id === "fita")?.ganho).toBe(false);
  });
});

describe("ITENS_A_GANHAR", () => {
  it("ITENS_A_GANHAR_Sao19SemRepetir", () => {
    // Act
    const chaves = new Set(ITENS_A_GANHAR.map(({ parte, id }) => `${parte}:${id}`));

    // Assert
    expect(ITENS_A_GANHAR).toHaveLength(19);
    expect(chaves.size).toBe(19);
  });
});
