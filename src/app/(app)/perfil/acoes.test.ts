import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Rascunho } from "@/domain/conta/cartao";

// Critérios em docs/features/ql-13-perfil.feature, "Fatia 3: as imagens próprias": trocar ou apagar uma imagem a
// tira do app, e ninguém usa a imagem de outra pessoa.

const ANA = "0b6a1f0e-1c2d-4e5f-8a9b-0c1d2e3f4a5b";
const BRUNO = "9f8e7d6c-5b4a-4c3d-9e2f-1a0b9c8d7e6f";
const ID_1 = "3c4d5e6f-7a8b-4c9d-8e0f-1a2b3c4d5e6f";
const ID_2 = "4d5e6f70-8a9b-4cad-9e1f-2a3b4c5d6e7f";
const imagem = (dono: string, lugar: "avatar" | "fundo", id: string) => ({ caminho: `${dono}/${lugar}-${id}.jpg`, x: 50, y: 50, zoom: 1 });

const banco = vi.hoisted(() => ({
  conta: "" as string | null,
  guardadas: null as unknown,
  gravar: vi.fn(),
  apagar: vi.fn(),
  lugar: vi.fn(),
  fixar: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/servidor", () => ({
  criarClienteDoServidor: async () => ({ auth: { getClaims: async () => ({ data: banco.conta ? { claims: { sub: banco.conta } } : null }) } }),
}));
vi.mock("@/lib/conta/servidor", () => ({
  imagensGuardadas: async () => banco.guardadas,
  gravarCartao: (...args: unknown[]) => banco.gravar(...args),
}));
vi.mock("@/lib/conta/imagens", () => ({
  apagarImagens: (...args: unknown[]) => banco.apagar(...args),
  lugarParaEnviar: (...args: unknown[]) => banco.lugar(...args),
}));
vi.mock("@/lib/perfil/favoritos", () => ({ gravarFavoritos: vi.fn() }));
vi.mock("@/lib/perfil/fixadas", () => ({ gravarFixadas: (...args: unknown[]) => banco.fixar(...args) }));

const { guardarFixadas, prepararEnvioDaImagem, salvarCartao } = await import("./acoes");

const RASCUNHO: Rascunho = { nome: "Ana", usuario: "", biografia: "", avatar: null, fundo: "fita", moldura: "simples", titulo: null, imagemDoAvatar: null, imagemDoFundo: null };

beforeEach(() => {
  banco.conta = ANA;
  banco.guardadas = { imagemDoAvatar: null, imagemDoFundo: null };
  banco.gravar.mockReset().mockResolvedValue("salvo");
  banco.apagar.mockReset().mockResolvedValue(true);
  banco.lugar.mockReset().mockResolvedValue({ caminho: `${ANA}/avatar-${ID_1}.jpg`, token: "licenca" });
});

describe("salvarCartao", () => {
  it("salvarCartao_ImagemNaPastaDaConta_SalvaESemNadaParaApagar", async () => {
    // Arrange
    const novo = { ...RASCUNHO, avatar: "imagem" as const, imagemDoAvatar: imagem(ANA, "avatar", ID_1) };

    // Act
    const resposta = await salvarCartao(novo);

    // Assert
    expect(resposta).toEqual({ salvo: true });
    expect(banco.gravar).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ avatar: "imagem", imagemDoAvatar: imagem(ANA, "avatar", ID_1) }));
    expect(banco.apagar).toHaveBeenCalledWith(expect.anything(), []);
  });

  it.each([
    ["na pasta de outra pessoa", imagem(BRUNO, "avatar", ID_1)],
    ["no lugar do fundo", imagem(ANA, "fundo", ID_1)],
    ["fora de qualquer pasta", { caminho: `avatar-${ID_1}.jpg`, x: 50, y: 50, zoom: 1 }],
    ["subindo uma pasta", { caminho: `${ANA}/../${BRUNO}/avatar-${ID_1}.jpg`, x: 50, y: 50, zoom: 1 }],
  ])("salvarCartao_ImagemDoAvatar_%s_RecusaSemGravar", async (_caso, daImagem) => {
    // Act
    const resposta = await salvarCartao({ ...RASCUNHO, avatar: "imagem", imagemDoAvatar: daImagem });

    // Assert
    expect(resposta).toEqual({ erro: "Não deu para salvar agora. Tente de novo." });
    expect(banco.gravar).not.toHaveBeenCalled();
    expect(banco.apagar).not.toHaveBeenCalled();
  });

  it("salvarCartao_TrocarAImagemDoFundo_ApagaAAntigaDepoisDeSalvar", async () => {
    // Arrange
    banco.guardadas = { imagemDoAvatar: imagem(ANA, "avatar", ID_1), imagemDoFundo: imagem(ANA, "fundo", ID_1) };
    const novo = { ...RASCUNHO, avatar: "imagem" as const, fundo: "imagem" as const, imagemDoAvatar: imagem(ANA, "avatar", ID_1), imagemDoFundo: imagem(ANA, "fundo", ID_2) };

    // Act
    await salvarCartao(novo);

    // Assert
    expect(banco.apagar).toHaveBeenCalledWith(expect.anything(), [`${ANA}/fundo-${ID_1}.jpg`]);
    expect(banco.gravar.mock.invocationCallOrder[0]).toBeLessThan(banco.apagar.mock.invocationCallOrder[0]);
  });

  it("salvarCartao_ApagarAImagemDoAvatar_ElaSaiDoBalde", async () => {
    // Arrange
    banco.guardadas = { imagemDoAvatar: imagem(ANA, "avatar", ID_1), imagemDoFundo: null };

    // Act
    await salvarCartao({ ...RASCUNHO, avatar: null, imagemDoAvatar: null });

    // Assert
    expect(banco.apagar).toHaveBeenCalledWith(expect.anything(), [`${ANA}/avatar-${ID_1}.jpg`]);
  });

  it.each(["em-uso", "erro"] as const)("salvarCartao_BancoRespondeu_%s_NaoApagaNada", async (resultado) => {
    // Arrange
    banco.guardadas = { imagemDoAvatar: imagem(ANA, "avatar", ID_1), imagemDoFundo: null };
    banco.gravar.mockResolvedValue(resultado);

    // Act
    await salvarCartao({ ...RASCUNHO, avatar: null, imagemDoAvatar: null });

    // Assert
    expect(banco.apagar).not.toHaveBeenCalled();
  });

  it("salvarCartao_SemLerAsImagensDeAgora_NaoGrava", async () => {
    // Arrange
    banco.guardadas = null;

    // Act
    const resposta = await salvarCartao(RASCUNHO);

    // Assert
    expect(resposta).toEqual({ erro: "Não deu para salvar agora. Tente de novo." });
    expect(banco.gravar).not.toHaveBeenCalled();
  });

  it("salvarCartao_SemImagemESemSessao_SalvaComoAntes", async () => {
    // Arrange
    banco.conta = null;

    // Act
    const resposta = await salvarCartao(RASCUNHO);

    // Assert
    expect(resposta).toEqual({ salvo: true });
  });
});

describe("prepararEnvioDaImagem", () => {
  it("prepararEnvioDaImagem_ComSessao_PedeOLugarNaPastaDeQuemEntrou", async () => {
    // Act
    const resposta = await prepararEnvioDaImagem("avatar");

    // Assert
    expect(banco.lugar).toHaveBeenCalledWith(expect.anything(), ANA, "avatar");
    expect(resposta).toEqual({ caminho: `${ANA}/avatar-${ID_1}.jpg`, token: "licenca" });
  });

  it("prepararEnvioDaImagem_SemSessao_Null", async () => {
    // Arrange
    banco.conta = null;

    // Act
    const resposta = await prepararEnvioDaImagem("fundo");

    // Assert
    expect(resposta).toBeNull();
    expect(banco.lugar).not.toHaveBeenCalled();
  });

  it("prepararEnvioDaImagem_LugarQueNaoExiste_Null", async () => {
    // Act
    const resposta = await prepararEnvioDaImagem("capa" as never);

    // Assert
    expect(resposta).toBeNull();
    expect(banco.lugar).not.toHaveBeenCalled();
  });
});

// Fatia 7: a resposta não diz se a conquista existe.
describe("guardarFixadas", () => {
  beforeEach(() => banco.fixar.mockReset());

  it("guardarFixadas_ListaNaOrdem_Grava", async () => {
    // Arrange
    banco.fixar.mockResolvedValue("salvo");

    // Act + Assert
    expect(await guardarFixadas([ID_2, ID_1])).toEqual({ salvo: true });
    expect(banco.fixar).toHaveBeenCalledWith(expect.anything(), [ID_2, ID_1]);
  });

  it("guardarFixadas_OBancoRecusou_UmAvisoSo", async () => {
    // Arrange
    banco.fixar.mockResolvedValue("erro");

    // Act + Assert
    expect(await guardarFixadas([ID_1])).toEqual({ erro: "Não deu para salvar as fixadas agora. Tente de novo." });
  });

  it.each([["um texto", "a"], ["números", [1]], ["nada", null]])("guardarFixadas_%s_NemChegaAoBanco", async (_, lista) => {
    // Act + Assert
    expect(await guardarFixadas(lista as unknown as string[])).toHaveProperty("erro");
    expect(banco.fixar).not.toHaveBeenCalled();
  });
});
