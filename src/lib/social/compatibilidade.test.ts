import { afterEach, describe, expect, it, vi } from "vitest";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { lerCompatibilidade, type TituloEmComum } from "./compatibilidade";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;
const BRUNO = "11111111-1111-4111-8111-111111111111";

function clienteQueResponde(resposta: { data?: unknown; error?: { code: string; message: string } }) {
  const rpc = vi.fn(async () => ({ data: null, error: null, ...resposta }));
  return { cliente: { rpc } as unknown as Cliente, rpc };
}

function obra(midia: TituloEmComum["midia"], titulo: string, minha: number, dele: number): TituloEmComum {
  return { id: titulo, midia, titulo, tituloOriginal: null, ano: null, autoria: null, capa: null, nota: null, status: "concluido", minha, dele };
}

describe("lerCompatibilidade", () => {
  afterEach(() => vi.restoreAllMocks());

  it("lerCompatibilidade_DezEmComum_AGeralAsMidiasEOsTitulosNaOrdemDoGosto", async () => {
    // Arrange
    const filmes = [5, 6, 7, 8, 9, 10].map((nota) => obra("filme", "Filme " + nota, nota, nota));
    const jogos = [1, 2, 3, 4].map((nota) => obra("jogo", "Jogo " + nota, nota, nota));
    const { cliente, rpc } = clienteQueResponde({ data: { situacao: "comparacao", titulos: [...jogos, ...filmes] } });
    // Act
    const compatibilidade = await lerCompatibilidade(cliente, BRUNO);
    // Assert
    expect(rpc).toHaveBeenCalledWith("comparar_notas", { chave: BRUNO });
    expect(compatibilidade).toMatchObject({
      situacao: "comparacao",
      geral: { emComum: 10, parecidas: 10, resultado: { tipo: "combinam", porcentagem: 100 } },
      porMidia: { filme: { emComum: 6 }, serie: { emComum: 0 }, jogo: { emComum: 4 }, livro: { emComum: 0 } },
    });
    const titulos = compatibilidade?.situacao === "comparacao" ? compatibilidade.titulos : [];
    expect(titulos.map(({ titulo }) => titulo)).toEqual(["Filme 10", "Filme 9", "Filme 8", "Filme 7", "Filme 6", "Filme 5", "Jogo 4", "Jogo 3", "Jogo 2", "Jogo 1"]);
  });

  it("lerCompatibilidade_NenhumEmComum_UmaComparacaoVazia", async () => {
    // Arrange
    const { cliente } = clienteQueResponde({ data: { situacao: "comparacao", titulos: [] } });
    // Act
    const compatibilidade = await lerCompatibilidade(cliente, BRUNO);
    // Assert
    expect(compatibilidade).toMatchObject({ situacao: "comparacao", titulos: [], geral: { emComum: 0, resultado: { tipo: "faltam", quantos: 10 } } });
  });

  it.each(["eu", "amigo"])("lerCompatibilidade_QuemEsconde_%s_SoASituacao", async (situacao) => {
    // Arrange
    const { cliente } = clienteQueResponde({ data: { situacao } });
    // Act
    const compatibilidade = await lerCompatibilidade(cliente, BRUNO);
    // Assert
    expect(compatibilidade).toEqual({ situacao });
  });

  it("lerCompatibilidade_QuemNaoEAmigo_Null", async () => {
    // Arrange
    const { cliente } = clienteQueResponde({ data: null });
    // Act
    const compatibilidade = await lerCompatibilidade(cliente, BRUNO);
    // Assert
    expect(compatibilidade).toBeNull();
  });

  it("lerCompatibilidade_OBancoFalha_NullComOCodigoNoLogESemAPessoa", async () => {
    // Arrange
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const { cliente } = clienteQueResponde({ error: { code: "57014", message: "canceling statement" } });
    // Act
    const compatibilidade = await lerCompatibilidade(cliente, BRUNO);
    // Assert
    expect(compatibilidade).toBeNull();
    expect(log).toHaveBeenCalledWith("[Amigos] não deu para comparar as notas", { codigo: "57014" });
  });
});
