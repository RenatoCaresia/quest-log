import { describe, expect, it } from "vitest";
import type { Fontes } from "../buscar";
import { criarFontes } from "./servidor";

// Sem a chave de uma fonte (num preview sem as variáveis, por exemplo), só ela fica
// fora do ar, e o recado no log diz qual variável falta.
describe("criarFontes", () => {
  it.each<[keyof Fontes, string]>([
    ["filmes", "TMDB_READ_ACCESS_TOKEN"],
    ["series", "TMDB_READ_ACCESS_TOKEN"],
    ["jogos", "TWITCH_CLIENT_ID e TWITCH_CLIENT_SECRET"],
    ["livros", "OPEN_LIBRARY_CONTACT_EMAIL"],
  ])("criarFontes_SemChaves_%sFalhaDizendoQueFalta %s", async (fonte, variaveis) => {
    // Arrange
    const fontes = criarFontes({});

    // Act
    const busca = fontes[fonte]("duna");

    // Assert
    await expect(busca).rejects.toThrow(`Falta ${variaveis}`);
  });
});
