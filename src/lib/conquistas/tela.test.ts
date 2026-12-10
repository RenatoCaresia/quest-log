import { describe, expect, it } from "vitest";
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";
import { avisoDasRetroativas, CONQUISTAS_NA_TELA, conquistasNoPerfil, nomeDaConquista } from "./tela";

// Os nomes e as regras de docs/regras-do-jogo.md (Conquistas).
describe("nomeDaConquista", () => {
  it.each<[Conquista, string]>([
    ["primeiro-passo", "Primeiro Passo"],
    ["maratonista", "Maratonista"],
    ["cinefilo-1", "Cinéfilo I"],
    ["seriador-1", "Seriador I"],
    ["leitor-1", "Leitor I"],
    ["zerador-1", "Zerador I"],
    ["multiverso", "Multiverso"],
    ["critico", "Crítico"],
    ["missao-cumprida", "Missão Cumprida"],
    ["desapego", "Desapego"],
  ])("nomeDaConquista_%s_%s", (conquista, nome) => {
    // Act
    const resultado = nomeDaConquista(conquista);

    // Assert
    expect(resultado).toBe(nome);
  });
});

describe("CONQUISTAS_NA_TELA", () => {
  it("conquistasNaTela_Todas_CadaUmaComODesenhoDela", () => {
    // Act
    const icones = CONQUISTAS.map((conquista) => CONQUISTAS_NA_TELA[conquista].icone);

    // Assert
    expect(new Set(icones).size).toBe(CONQUISTAS.length);
  });

  it.each<[Conquista, string]>([
    ["cinefilo-1", "Concluir 10 filmes"],
    ["missao-cumprida", "Completar a primeira side quest"],
  ])("conquistasNaTela_%s_ARegraDoGherkin", (conquista, regra) => {
    // Act
    const resultado = CONQUISTAS_NA_TELA[conquista].regra;

    // Assert
    expect(resultado).toBe(regra);
  });
});

// Critério "Desbloqueadas e trancadas" de docs/features/ql-06-conquistas.feature.
describe("conquistasNoPerfil", () => {
  const HOJE = { agora: new Date("2026-12-10T18:00:00.000Z"), fuso: "America/Sao_Paulo" };
  const filme = (dia: number) => ({
    midia: "filme" as const,
    status: "concluido" as const,
    statusDesde: `2026-12-0${dia}T15:00:00.000Z`,
    avaliadoEm: null,
  });

  it("conquistasNoPerfil_PrimeiroPassoE4Filmes_DataDaDesbloqueadaEPlacarDasTrancadas", () => {
    // Arrange: o Primeiro Passo às 23h de 3/12 em São Paulo, que já é 4/12 em UTC
    const desbloqueadas = new Map<Conquista, string>([["primeiro-passo", "2026-12-04T02:00:00.000Z"]]);
    const historico = { itens: [1, 2, 3, 4].map(filme), sideQuestsCompletadasEm: [] };

    // Act
    const conquistas = conquistasNoPerfil(desbloqueadas, historico, HOJE);

    // Assert
    expect(conquistas.map((conquista) => conquista.conquista)).toEqual(CONQUISTAS);
    expect(conquistas[0]).toEqual({ conquista: "primeiro-passo", data: "3 de dezembro", placar: null });
    expect(conquistas[2]).toEqual({ conquista: "cinefilo-1", data: null, placar: { atual: 4, meta: 10 } });
  });

  it("conquistasNoPerfil_DesbloqueadaEmOutroAno_ComOAno", () => {
    // Arrange
    const desbloqueadas = new Map<Conquista, string>([["desapego", "2025-03-12T15:00:00.000Z"]]);

    // Act
    const conquistas = conquistasNoPerfil(desbloqueadas, { itens: [], sideQuestsCompletadasEm: [] }, HOJE);

    // Assert
    expect(conquistas.find((conquista) => conquista.conquista === "desapego")?.data).toBe("12 de março de 2025");
  });
});

// Critérios "As conquistas retroativas" e "O texto do aviso das retroativas" de
// docs/features/ql-06-conquistas.feature.
describe("avisoDasRetroativas", () => {
  it("avisoDasRetroativas_Nenhuma_SemAviso", () => {
    // Act
    const aviso = avisoDasRetroativas([]);

    // Assert
    expect(aviso).toBeNull();
  });

  it.each<[string, Conquista[], string, string, string]>([
    ["Uma", ["desapego"], "Você já tinha 1 conquista", "+500 XP", "Desapego"],
    ["DuasForaDeOrdem", ["cinefilo-1", "primeiro-passo"], "Você já tinha 2 conquistas", "+1.000 XP", "Primeiro Passo e Cinéfilo I"],
    ["Tres", ["critico", "maratonista", "primeiro-passo"], "Você já tinha 3 conquistas", "+1.500 XP", "Primeiro Passo, Maratonista e Crítico"],
    [
      "Dez",
      [...CONQUISTAS],
      "Você já tinha 10 conquistas",
      "+5.000 XP",
      "Primeiro Passo, Maratonista, Cinéfilo I, Seriador I, Leitor I, Zerador I, Multiverso, Crítico, Missão Cumprida e Desapego",
    ],
  ])("avisoDasRetroativas_%s_OTituloOXpEOsNomes", (_caso, retroativas, titulo, xp, nomes) => {
    // Act
    const aviso = avisoDasRetroativas(retroativas);

    // Assert: as placas vêm na ordem das regras do jogo
    expect(aviso).toEqual({ titulo, xp, nomes, conquistas: CONQUISTAS.filter((conquista) => retroativas.includes(conquista)) });
  });
});
