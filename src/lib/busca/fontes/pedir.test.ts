import { http, HttpResponse } from "msw/http";
import { setupServer } from "msw/node";
import { delay } from "msw/utils";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { pedirJson } from "./pedir";

// O MSW responde no lugar da internet: nenhum teste chama uma API de verdade.
const URL_DA_FONTE = "https://api.exemplo.test/busca";
const servidor = setupServer();

beforeAll(() => servidor.listen({ onUnhandledFrame: "error" }));
afterEach(() => servidor.resetHandlers());
afterAll(() => servidor.close());

describe("pedirJson", () => {
  it("pedirJson_Resposta200_DevolveOJson", async () => {
    // Arrange
    servidor.use(http.get(URL_DA_FONTE, () => HttpResponse.json({ results: [1, 2] })));

    // Act
    const json = await pedirJson(URL_DA_FONTE);

    // Assert
    expect(json).toEqual({ results: [1, 2] });
  });

  it("pedirJson_Resposta500_Falha", async () => {
    // Arrange
    servidor.use(http.get(URL_DA_FONTE, () => HttpResponse.json({ erro: "interno" }, { status: 500 })));

    // Act
    const pedido = pedirJson(URL_DA_FONTE);

    // Assert
    await expect(pedido).rejects.toThrow("api.exemplo.test respondeu HTTP 500");
  });

  it("pedirJson_FontePassaDoTempoLimite_Falha", async () => {
    // Arrange: a fonte nunca responde
    servidor.use(
      http.get(URL_DA_FONTE, async () => {
        await delay("infinite");
        return HttpResponse.json({});
      }),
    );

    // Act: 50 ms no teste, no lugar dos 5 s de verdade
    const pedido = pedirJson(URL_DA_FONTE, {}, 50);

    // Assert
    await expect(pedido).rejects.toThrow("api.exemplo.test demorou mais de 50 ms");
  });

  it("pedirJson_SemRede_Falha", async () => {
    // Arrange: a conexão cai antes de qualquer resposta
    servidor.use(http.get(URL_DA_FONTE, () => HttpResponse.error()));

    // Act
    const pedido = pedirJson(URL_DA_FONTE);

    // Assert
    await expect(pedido).rejects.toThrow();
  });
});
