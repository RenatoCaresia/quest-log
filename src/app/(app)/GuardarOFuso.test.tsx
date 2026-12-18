import { render } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { GuardarOFuso } from "./GuardarOFuso";

afterEach(() => vi.unstubAllGlobals());

it("GuardarOFuso_AoAbrir_MandaOFusoDoNavegador", () => {
  // Arrange
  const fetch = vi.fn(async () => new Response("{}"));
  vi.stubGlobal("fetch", fetch);
  const fuso = Intl.DateTimeFormat().resolvedOptions().timeZone;

  // Act
  render(<GuardarOFuso />);

  // Assert
  expect(fetch).toHaveBeenCalledWith("/api/fuso", expect.objectContaining({ method: "POST", body: JSON.stringify({ fuso }) }));
});

it("GuardarOFuso_PedidoFalhou_NaoQuebraATela", () => {
  // Arrange
  vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new Error("sem rede"))));

  // Act
  const { container } = render(<GuardarOFuso />);

  // Assert
  expect(container).toBeEmptyDOMElement();
});

// QL-12, docs/features/ql-12-minha-conta.feature: "Os outros aparelhos saem".
it.each([
  [401, 1],
  [200, 0],
  [500, 0],
])("GuardarOFuso_Resposta%i_SaiDaConta%iVezes", async (status, vezes) => {
  // Arrange
  const pedido = Promise.resolve(new Response("{}", { status }));
  vi.stubGlobal("fetch", vi.fn(() => pedido));
  const sairDaConta = vi.fn();

  // Act
  render(<GuardarOFuso sairDaConta={sairDaConta} />);
  await pedido;
  await Promise.resolve();

  // Assert
  expect(sairDaConta).toHaveBeenCalledTimes(vezes);
});
