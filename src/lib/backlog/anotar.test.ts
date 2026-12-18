import { describe, expect, it, vi } from "vitest";
import type { ResultadoDaBusca } from "@/lib/busca/resultado";
import { acoesQueAnotam, type Anotacoes } from "./anotar";
import type { AcoesDoBacklog } from "./na-busca";

const DUNA: ResultadoDaBusca = {
  id: "ol-OL893415W",
  midia: "livro",
  titulo: "Duna",
  tituloOriginal: null,
  ano: 1965,
  autoria: "Frank Herbert",
  capa: null,
  nota: 4.3,
};

function anotacoesDeMentira(): Anotacoes {
  return { aoEntrar: vi.fn(), aoMudar: vi.fn(), aoSair: vi.fn() };
}

function acoesQueRespondem(resposta: Partial<{ adicionar: Awaited<ReturnType<AcoesDoBacklog["adicionar"]>>; mudar: { erro?: string }; tirar: boolean }>): AcoesDoBacklog {
  return {
    adicionar: vi.fn<AcoesDoBacklog["adicionar"]>().mockResolvedValue(resposta.adicionar ?? { resultado: "adicionado" }),
    mudar: vi.fn<AcoesDoBacklog["mudar"]>().mockResolvedValue(resposta.mudar ?? {}),
    tirar: vi.fn<AcoesDoBacklog["tirar"]>().mockResolvedValue(resposta.tirar ?? true),
  };
}

describe("acoesQueAnotam", () => {
  it("adicionar_EntrouNoBacklog_AnotaOItemEDevolveARespostaDoServidor", async () => {
    // Arrange
    const anotacoes = anotacoesDeMentira();
    const acoes = acoesQueAnotam(acoesQueRespondem({ adicionar: { resultado: "adicionado" } }), anotacoes);

    // Act
    const resposta = await acoes.adicionar(DUNA, "concluido");

    // Assert: o status conta, porque um concluído já libera o Início
    expect(anotacoes.aoEntrar).toHaveBeenCalledWith(DUNA, "concluido");
    expect(resposta).toEqual({ resultado: "adicionado" });
  });

  it("adicionar_JaEstavaNoBacklog_NaoAnotaDeNovo", async () => {
    // Arrange: quem já estava no backlog já foi contado quando a tela abriu
    const anotacoes = anotacoesDeMentira();
    const acoes = acoesQueAnotam(acoesQueRespondem({ adicionar: { resultado: "ja_estava", status: "quero" } }), anotacoes);

    // Act
    await acoes.adicionar(DUNA, "quero");

    // Assert
    expect(anotacoes.aoEntrar).not.toHaveBeenCalled();
  });

  it.each([
    ["Gravou", {}, 1],
    ["Falhou", { erro: "Não deu" }, 0],
  ])("mudar_%s_AnotaSoOQueGravou", async (_cenario, mudar, anotou) => {
    // Arrange
    const anotacoes = anotacoesDeMentira();
    const acoes = acoesQueAnotam(acoesQueRespondem({ mudar }), anotacoes);

    // Act
    const resposta = await acoes.mudar(DUNA.id, "concluido");

    // Assert
    expect(vi.mocked(anotacoes.aoMudar).mock.calls).toEqual(anotou ? [[DUNA.id, "concluido"]] : []);
    expect(resposta).toEqual(mudar);
  });

  it("tirar_DesfezNoServidor_AnotaQueSaiuEDevolveARespostaDoServidor", async () => {
    // Arrange
    const anotacoes = anotacoesDeMentira();
    const acoes = acoesQueAnotam(acoesQueRespondem({ tirar: true }), anotacoes);

    // Act
    const desfez = await acoes.tirar(DUNA.id);

    // Assert
    expect(anotacoes.aoSair).toHaveBeenCalledWith(DUNA.id);
    expect(desfez).toBe(true);
  });

  it("tirar_ServidorNaoDesfez_ContinuaContando", async () => {
    // Arrange: o item continua no backlog, então continua nas vagas e no contador
    const anotacoes = anotacoesDeMentira();
    const acoes = acoesQueAnotam(acoesQueRespondem({ tirar: false }), anotacoes);

    // Act
    await acoes.tirar(DUNA.id);

    // Assert
    expect(anotacoes.aoSair).not.toHaveBeenCalled();
  });
});
