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
