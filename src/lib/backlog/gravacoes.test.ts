import { describe, expect, it, vi } from "vitest";
import { criarGravacoes, esperarGravarAntesDeIr, gravarNaFicha, type CliqueNoLink } from "./gravacoes";

/** Uma promessa que o teste resolve quando quiser, como a resposta de um servidor. */
function respostaDoServidor() {
  let responder: () => void = () => {};
  const pedido = new Promise<void>((pronto) => {
    responder = pronto;
  });
  return { pedido, responder };
}

describe("criarGravacoes", () => {
  it("pendente_ComUmaGravacaoACaminho_DizQueSim", () => {
    // Arrange
    const gravacoes = criarGravacoes();
    const { pedido } = respostaDoServidor();

    // Act
    gravacoes.acompanhar(pedido);

    // Assert
    expect(gravacoes.pendente()).toBe(true);
  });

  it("pendente_DepoisQueOServidorResponde_DizQueNao", async () => {
    // Arrange
    const gravacoes = criarGravacoes();
    const { pedido, responder } = respostaDoServidor();
    gravacoes.acompanhar(pedido);

    // Act
    responder();
    await pedido;
    await Promise.resolve();

    // Assert
    expect(gravacoes.pendente()).toBe(false);
  });

  it("pendente_DepoisQueAGravacaoFalha_DizQueNao", async () => {
    // Arrange
    const gravacoes = criarGravacoes();
    const pedido = Promise.reject(new Error("sem conexão"));

    // Act
    await gravacoes.acompanhar(pedido).catch(() => {});
    await Promise.resolve();

    // Assert
    expect(gravacoes.pendente()).toBe(false);
  });

  it("esperar_ComDuasGravacoes_SoTerminaDepoisDaUltima", async () => {
    // Arrange
    const gravacoes = criarGravacoes();
    const adicionar = respostaDoServidor();
    const tirar = respostaDoServidor();
    gravacoes.acompanhar(adicionar.pedido);
    gravacoes.acompanhar(tirar.pedido);
    let terminou = false;

    // Act
    const espera = gravacoes.esperar().then(() => {
      terminou = true;
    });
    adicionar.responder();
    await adicionar.pedido;
    await Promise.resolve();
    const depoisDaPrimeira = terminou;
    tirar.responder();
    await espera;

    // Assert
    expect({ depoisDaPrimeira, depoisDaUltima: terminou }).toEqual({ depoisDaPrimeira: false, depoisDaUltima: true });
  });

  // A volta da ficha só sai se a gravação deu certo (P3, docs/features/ql-04-concluir-e-avaliar.feature).
  it("esperar_AGravacaoDeuCerto_DizQueDeuCerto", async () => {
    // Arrange
    const gravacoes = criarGravacoes();
    const { pedido, responder } = respostaDoServidor();
    gravacoes.acompanhar(pedido);

    // Act
    const espera = gravacoes.esperar();
    responder();

    // Assert
    await expect(espera).resolves.toBe(true);
  });

  it("esperar_AGravacaoFalhouSemRede_DizQueNaoDeuCerto", async () => {
    // Arrange: sem rede, a Server Action lança o erro em vez de responder
    const gravacoes = criarGravacoes();
    gravacoes.acompanhar(Promise.reject(new Error("sem conexão"))).catch(() => {});

    // Act
    const deuCerto = await gravacoes.esperar();

    // Assert
    expect(deuCerto).toBe(false);
  });

  it("esperar_OServidorRespondeuComErro_DizQueNaoDeuCerto", async () => {
    // Arrange: a Server Action responde, mas com o erro, como a nota que não gravou
    const gravacoes = criarGravacoes();
    const resposta = Promise.resolve({ erro: "Não deu para salvar a sua nota." });
    gravacoes.acompanhar(resposta, (respondeu) => Boolean(respondeu.erro));

    // Act
    const deuCerto = await gravacoes.esperar();

    // Assert
    expect(deuCerto).toBe(false);
  });
});

/** Um clique de mentira num link, com o que mudar por cima. */
function clique(extra: Partial<CliqueNoLink> = {}) {
  const link = { click: vi.fn() };
  const evento: CliqueNoLink = {
    button: 0,
    ctrlKey: false,
    metaKey: false,
    shiftKey: false,
    altKey: false,
    defaultPrevented: false,
    preventDefault: vi.fn(),
    currentTarget: link,
    ...extra,
  };
  return { evento, link };
}

// Tabela de decisão: com uma gravação a caminho, o clique comum espera e clica de novo; o que
// abre outra aba ou outra janela, e o clique que outro código já cancelou, seguem como estão.
describe("esperarGravarAntesDeIr", () => {
  it.each<[string, boolean, Partial<CliqueNoLink>, boolean]>([
    ["sem gravação, clique comum", false, {}, false],
    ["com gravação, clique comum", true, {}, true],
    ["com gravação, Ctrl", true, { ctrlKey: true }, false],
    ["com gravação, Cmd", true, { metaKey: true }, false],
    ["com gravação, Shift", true, { shiftKey: true }, false],
    ["com gravação, Alt", true, { altKey: true }, false],
    ["com gravação, botão do meio", true, { button: 1 }, false],
    ["com gravação, já cancelado", true, { defaultPrevented: true }, false],
  ])("esperarGravarAntesDeIr_%s_Segura %s", (_caso, comGravacao, extra, segura) => {
    // Arrange
    const gravacoes = criarGravacoes();
    if (comGravacao) gravacoes.acompanhar(new Promise(() => {}));
    const { evento } = clique(extra);

    // Act
    esperarGravarAntesDeIr(evento, gravacoes);

    // Assert
    expect(vi.mocked(evento.preventDefault).mock.calls.length > 0).toBe(segura);
  });

  it("esperarGravarAntesDeIr_GravacaoVolta_ClicaDeNovoNoLink", async () => {
    // Arrange
    const gravacoes = criarGravacoes();
    const { pedido, responder } = respostaDoServidor();
    gravacoes.acompanhar(pedido);
    const { evento, link } = clique();

    // Act
    esperarGravarAntesDeIr(evento, gravacoes);
    const antes = link.click.mock.calls.length;
    responder();
    await gravacoes.esperar();
    await Promise.resolve();

    // Assert
    expect({ antes, depois: link.click.mock.calls.length }).toEqual({ antes: 0, depois: 1 });
  });
});

describe("gravarNaFicha", () => {
  it.each([
    { caso: "deu certo", deuCerto: true },
    { caso: "falhou", deuCerto: false },
  ])("gravarNaFicha_OCorpo$caso_AEsperaDizOMesmo", async ({ deuCerto }) => {
    // Arrange
    const gravacoes = criarGravacoes();

    // Act
    void gravarNaFicha(async () => deuCerto, gravacoes);

    // Assert
    expect(gravacoes.pendente()).toBe(true);
    await expect(gravacoes.esperar()).resolves.toBe(deuCerto);
  });
});
