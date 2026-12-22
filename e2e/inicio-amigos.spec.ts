import { expect, test } from "@playwright/test";
import { esperarOEfeitoDaFita } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

test("início: as abas preservam as fitas e o uso individual", { tag: "@celular" }, async ({ page, isMobile }) => {
  // Arrange
  await criarContaConfirmada(page);
  const abas = page.getByRole("navigation", { name: "Abas do Início" });
  const barra = page.getByRole("navigation", { name: "Principal" });
  const largura = async () => {
    await esperarOEfeitoDaFita(page);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  };

  // Act
  await expect(abas.getByRole("link", { name: "Meu início" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Indicações" })).toHaveCount(0);
  await largura();
  const amigos = abas.getByRole("link", { name: "Amigos" });
  if (isMobile) await amigos.tap();
  else await amigos.click();

  // Assert
  await expect(page).toHaveURL(/\/inicio\/amigos$/);
  await expect(abas.getByRole("link", { name: "Amigos" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { name: "Atividade recente" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Buscar pessoas" })).toBeVisible();
  await expect(barra.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  if (isMobile) await expect(barra.getByRole("link")).toHaveCount(4);
  await largura();
  await abas.getByRole("link", { name: "Meu início" }).click();
  await expect(page.getByRole("heading", { name: "Em andamento" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Seu resumo" })).toHaveCount(0);
});
