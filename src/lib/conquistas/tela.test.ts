import { describe, expect, it } from "vitest";
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";
import { CONQUISTAS_NA_TELA, nomeDaConquista } from "./tela";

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
