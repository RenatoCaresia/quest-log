import { describe, expect, it } from "vitest";
import type { Midia } from "@/lib/busca/resultado";
import { detalheDaMidia, linhasDosStatus, mesCurto, nomeDoMes, nomeDoRecorte, notaCurta, notaMedia, obrasPorMidia, oQueForamConcluidas, resumoDoMes } from "./tela";

// Os textos da trajetória, como no Gherkin: docs/features/ql-13-perfil.feature, fatia 5.
const de = (...midias: Midia[]) => midias.map((midia) => ({ midia }));

describe("detalheDaMidia", () => {
  const DE_2026 = { progresso: { paginas: 2400, episodios: 120 }, anoDeAgora: 2026, noAnoDeAgora: 1 };

  it.each([
    ["filme", "sempre", "1 em 2026"],
    ["jogo", "sempre", "1 em 2026"],
    ["serie", "sempre", "120 episódios"],
    ["livro", "sempre", "2.400 páginas"],
    ["livro", 2026, "2.400 páginas"],
    ["filme", 2026, null],
  ] as const)("detalheDaMidia_%sEm%s_%s", (midia, periodo, esperado) => {
    // Act
    const detalhe = detalheDaMidia(midia, { periodo, ...DE_2026 });

    // Assert
    expect(detalhe).toBe(esperado);
  });

  it.each([
    ["livro", 0, "sem páginas registradas"],
    ["livro", 1, "1 página"],
    ["serie", 0, "sem episódios registrados"],
    ["serie", 1, "1 episódio"],
  ] as const)("detalheDaMidia_%sCom%i_%s", (midia, quantos, esperado) => {
    // Act
    const detalhe = detalheDaMidia(midia, { ...DE_2026, periodo: 1998, progresso: { paginas: quantos, episodios: quantos } });

    // Assert
    expect(detalhe).toBe(esperado);
  });
});

describe("oQueForamConcluidas", () => {
  it.each([
    [null, 1, "obra concluída"],
    [null, 0, "obras concluídas"],
    ["filme", 1, "filme assistido"],
    ["filme", 3, "filmes assistidos"],
    ["serie", 2, "séries concluídas"],
    ["livro", 1, "livro lido"],
    ["jogo", 2, "jogos finalizados"],
  ] as const)("oQueForamConcluidas_%sCom%i_%s", (midia, quantas, esperado) => {
    // Act
    const texto = oQueForamConcluidas(quantas, midia);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("os meses", () => {
  it("nomeDoMes_Marco_ComMaiusculaEOAno", () => {
    // Act
    const [nome, curto] = [nomeDoMes("2024-03"), mesCurto("2024-03")];

    // Assert
    expect([nome, curto]).toEqual(["Março de 2024", "mar"]);
  });

  it("obrasPorMidia_ForaDeOrdem_NaOrdemDoPerfil", () => {
    // Act
    const texto = obrasPorMidia(de("jogo", "livro", "filme", "serie", "filme"));

    // Assert
    expect(texto).toBe("2 filmes, 1 série, 1 livro, 1 jogo");
  });

  it("obrasPorMidia_Nenhuma_NenhumaObra", () => {
    // Act
    const texto = obrasPorMidia([]);

    // Assert
    expect(texto).toBe("nenhuma obra");
  });

  it.each([
    ["ComObras", de("filme"), null, "1 filme"],
    ["Vazio", [], null, "Nenhuma obra neste mês"],
    ["SemAMidiaEscolhida", [], "livro", "Nada de livros neste mês"],
  ] as const)("resumoDoMes_%s_%#", (_, obras, midia, esperado) => {
    // Act
    const texto = resumoDoMes(obras, midia);

    // Assert
    expect(texto).toBe(esperado);
  });
});

describe("os números", () => {
  it.each([
    [3.8, "nota média 3,8"],
    [4, "nota média 4,0"],
    [null, "sem nota"],
  ])("notaMedia_%s_%s", (media, esperado) => {
    // Act
    const texto = notaMedia(media);

    // Assert
    expect(texto).toBe(esperado);
  });

  it.each([
    [1, "0,5"],
    [7, "3,5"],
    [10, "5"],
  ])("notaCurta_%i_%s", (nota, esperado) => {
    // Act
    const texto = notaCurta(nota);

    // Assert
    expect(texto).toBe(esperado);
  });

  it.each([
    [null, "sempre", "Todas as mídias, desde sempre"],
    ["filme", 2026, "Filmes, em 2026"],
  ] as const)("nomeDoRecorte_%sEm%s_%s", (midia, periodo, esperado) => {
    // Act
    const nome = nomeDoRecorte(midia, periodo);

    // Assert
    expect(nome).toBe(esperado);
  });

  it("linhasDosStatus_Todos_DasConcluidasAsAbandonadas", () => {
    // Act
    const linhas = linhasDosStatus({ quero: 8, em_andamento: 7, pausado: 1, abandonado: 2, concluido: 24 });

    // Assert
    expect(linhas.map(({ nome, quantas }) => `${nome} ${quantas}`)).toEqual(["Concluídas 24", "Em andamento 7", "Na lista 8", "Pausadas 1", "Abandonadas 2"]);
  });
});
