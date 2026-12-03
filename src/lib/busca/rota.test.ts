import { describe, expect, it, vi } from "vitest";
import type { Fontes } from "./buscar";
import type { ResultadoDaBusca } from "./resultado";
import { responderBusca } from "./rota";

const duna: ResultadoDaBusca = {
  id: "tmdb-filme-438631",
  midia: "filme",
  titulo: "Duna",
  tituloOriginal: "Dune",
  ano: 2021,
  autoria: null,
  capa: null,
  nota: 3.9,
};

function fontesDeMentira(): Fontes {
  return {
    filmes: vi.fn().mockResolvedValue([duna]),
    series: vi.fn().mockResolvedValue([]),
    jogos: vi.fn().mockResolvedValue([]),
    livros: vi.fn().mockResolvedValue([]),
  };
}

describe("responderBusca", () => {
  it("responderBusca_SemLogin_401SemChamarAsApis", async () => {
    // Arrange
    const fontes = fontesDeMentira();
    const montarFontes = vi.fn(() => fontes);

    // Act
    const resposta = await responderBusca({ logado: false, termo: "duna", fontes: montarFontes });

    // Assert: as chaves das APIs não podem ser gastas por quem não entrou
    expect(resposta).toEqual({ status: 401, corpo: { erro: "Entre na sua conta para buscar." } });
    expect(montarFontes).not.toHaveBeenCalled();
  });

  it("responderBusca_ComLogin_DevolveABusca", async () => {
    // Arrange
    const fontes = fontesDeMentira();

    // Act
    const resposta = await responderBusca({ logado: true, termo: "duna", fontes: () => fontes });

    // Assert
    expect(resposta).toEqual({ status: 200, corpo: { resultados: [duna], foraDoAr: [] } });
  });

  it("responderBusca_SemOTermo_ListaVaziaSemChamarAsApis", async () => {
    // Arrange: /api/busca sem o ?q=
    const fontes = fontesDeMentira();

    // Act
    const resposta = await responderBusca({ logado: true, termo: null, fontes: () => fontes });

    // Assert
    expect(resposta).toEqual({ status: 200, corpo: { resultados: [], foraDoAr: [] } });
    expect(fontes.filmes).not.toHaveBeenCalled();
  });
});
