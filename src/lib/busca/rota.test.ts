import { describe, expect, it, vi } from "vitest";
import type { Fontes } from "./buscar";
import type { FontesDoEmAlta } from "./emAlta";
import type { ResultadoDaBusca } from "./resultado";
import { responderBusca, responderEmAlta } from "./rota";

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

  it("responderBusca_ComLogin_DizOQueJaEstaNoBacklog", async () => {
    // Arrange: o filme "Duna" já está no backlog, sendo assistido
    const fontes = fontesDeMentira();
    const consultarBacklog = vi.fn().mockResolvedValue({ noBacklog: { "tmdb-filme-438631": "em_andamento" }, progressos: {} });

    // Act
    const resposta = await responderBusca({ logado: true, termo: "duna", fontes: () => fontes, consultarBacklog });

    // Assert
    expect({ consultou: consultarBacklog.mock.calls.map(([ids]) => ids), corpo: resposta.corpo }).toEqual({
      consultou: [["tmdb-filme-438631"]],
      corpo: { resultados: [duna], foraDoAr: [], noBacklog: { "tmdb-filme-438631": "em_andamento" }, progressos: {} },
    });
  });

  it("responderBusca_ConsultaDoBacklogFalha_BuscaContinuaSemOsSelos", async () => {
    // Arrange: o banco não responde, mas as APIs sim
    const fontes = fontesDeMentira();
    const consultarBacklog = vi.fn().mockRejectedValue(new Error("o banco não respondeu"));

    // Act
    const resposta = await responderBusca({ logado: true, termo: "duna", fontes: () => fontes, consultarBacklog });

    // Assert: buscar é mais importante que o selo; sem ele, a capa mostra "Adicionar"
    expect(resposta).toEqual({ status: 200, corpo: { resultados: [duna], foraDoAr: [], noBacklog: {}, progressos: {} } });
  });

  it("responderBusca_SemResultados_NaoConsultaOBacklog", async () => {
    // Arrange
    const fontes: Fontes = { filmes: vi.fn().mockResolvedValue([]), series: vi.fn().mockResolvedValue([]), jogos: vi.fn().mockResolvedValue([]), livros: vi.fn().mockResolvedValue([]) };
    const consultarBacklog = vi.fn();

    // Act
    await responderBusca({ logado: true, termo: "xyzxyz", fontes: () => fontes, consultarBacklog });

    // Assert: uma ida ao banco a menos a cada busca sem resultado
    expect(consultarBacklog).not.toHaveBeenCalled();
  });
});

/** As fontes do "Em alta": só os filmes têm um título. */
function fontesDoEmAltaDeMentira(): FontesDoEmAlta {
  return {
    filmes: vi.fn().mockResolvedValue([duna]),
    series: vi.fn().mockResolvedValue([]),
    jogos: vi.fn().mockResolvedValue([]),
    livros: vi.fn().mockResolvedValue([]),
  };
}

// Critérios em docs/features/ql-11-em-alta.feature.
describe("responderEmAlta", () => {
  it("responderEmAlta_SemLogin_401SemChamarAsApis", async () => {
    // Arrange
    const montarFontes = vi.fn(fontesDoEmAltaDeMentira);

    // Act
    const resposta = await responderEmAlta({ logado: false, fontes: montarFontes });

    // Assert
    expect(resposta).toEqual({ status: 401, corpo: { erro: "Entre na sua conta para ver o que está em alta." } });
    expect(montarFontes).not.toHaveBeenCalled();
  });

  it("responderEmAlta_ComLogin_DizOQueJaEstaNoBacklog", async () => {
    // Arrange: o Duna em alta já está no backlog como "Assistindo"
    const statusNoBacklog = vi.fn().mockResolvedValue({ "tmdb-filme-438631": "em_andamento" });

    // Act
    const resposta = await responderEmAlta({ logado: true, fontes: fontesDoEmAltaDeMentira, statusNoBacklog });

    // Assert
    expect(resposta).toEqual({
      status: 200,
      corpo: {
        fileiras: [{ midia: "filme", resultados: [duna] }],
        foraDoAr: [],
        noBacklog: { "tmdb-filme-438631": "em_andamento" },
      },
    });
    expect(statusNoBacklog).toHaveBeenCalledWith(["tmdb-filme-438631"]);
  });

  it("responderEmAlta_ConsultaDoBacklogFalha_FileirasSemOsSelos", async () => {
    // Arrange
    const statusNoBacklog = vi.fn().mockRejectedValue(new Error("banco fora do ar"));

    // Act
    const resposta = responderEmAlta({ logado: true, fontes: fontesDoEmAltaDeMentira, statusNoBacklog });

    // Assert: ver o que está em alta vale mais que o selo; as capas só mostram "Adicionar"
    await expect(resposta).resolves.toEqual({
      status: 200,
      corpo: { fileiras: [{ midia: "filme", resultados: [duna] }], foraDoAr: [], noBacklog: {} },
    });
  });
});
