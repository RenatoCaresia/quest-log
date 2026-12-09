import { expect, test } from "@playwright/test";
import { criarContaConfirmada } from "./apoio/conta";

// O que está em alta na busca vazia: docs/features/ql-11-em-alta.feature.
// A rota /api/em-alta pede as tendências às fontes falsas (e2e/apoio/fontes-falsas.mjs), com as
// respostas reais gravadas em 09/12/2026.

test("em alta: sem entrar na conta, a rota não responde", async ({ request }) => {
  // Act
  const resposta = await request.get("/api/em-alta");

  // Assert
  expect(resposta.status()).toBe(401);
});

test("em alta: com a conta, a rota traz os 5 primeiros de cada mídia, na ordem", async ({ page }) => {
  // Arrange
  await criarContaConfirmada(page);

  // Act
  const resposta = await page.request.get("/api/em-alta");

  // Assert
  expect(resposta.status()).toBe(200);
  const { fileiras, foraDoAr } = (await resposta.json()) as {
    fileiras: { midia: string; resultados: { titulo: string }[] }[];
    foraDoAr: string[];
  };
  expect(foraDoAr).toEqual([]);
  expect(fileiras.map((fileira) => [fileira.midia, fileira.resultados.length, fileira.resultados[0].titulo])).toEqual([
    ["filme", 5, "Vingadores: Doutor Destino"],
    ["serie", 5, "Signal"],
    ["jogo", 5, "Grand Theft Auto VI"],
    ["livro", 5, "Atomic Habits"],
  ]);
});
