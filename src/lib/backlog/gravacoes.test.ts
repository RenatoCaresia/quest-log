import { describe, expect, it } from "vitest";
import { criarGravacoes } from "./gravacoes";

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
});
