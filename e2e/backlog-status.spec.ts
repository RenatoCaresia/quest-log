import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComDuna, esperarGravar, esperarOEfeitoDaFita, mudarStatusPara as mudarPara } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// Gerenciar o backlog, parte do status (QL-04): docs/features/ql-04-backlog.feature.
// A busca é simulada, como em busca.spec.ts; o resto passa pelo Supabase local de verdade.

const status = (page: Page, texto: RegExp) => page.getByRole("article").getByText(texto);

test("backlog: o card abre a página do item, e o status muda só pela tabela", async ({ page }) => {
  await contaComDuna(page);

  await test.step("o card do Backlog abre a página do item", async () => {
    await page.goto("/backlog");
    await page.getByRole("link", { name: /^Duna, livro, Frank Herbert · 1965, Na lista · desde/ }).click();
    await expect(page).toHaveURL(/\/backlog\/ol-OL893415W$/);
    await expect(page.getByRole("heading", { name: "Duna", level: 1 })).toBeVisible();
    await expect(status(page, /^Na lista · desde \d/)).toBeVisible();
  });

  // As opções ficam à vista desde 17/12/2026, com o status de agora destacado entre elas.
  const opcoes = page.getByRole("list", { name: "Status" }).getByRole("button");

  await test.step("de Na lista: Lendo, Concluído e Abandonado, sem Pausado", async () => {
    await expect(opcoes).toHaveText(["Na lista", "Lendo", "Concluído", "Abandonado"]);
    await expect(opcoes.and(page.locator("[aria-pressed=true]"))).toHaveText(["Na lista"]);
    // O card acabou de abrir a ficha: o "▶ PLAY" ainda esmaecia, e o axe acusava o contraste dele.
    await esperarOEfeitoDaFita(page);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.map((violacao) => violacao.id)).toEqual([]);
    await mudarPara(page, "Lendo");
    await expect(status(page, /^Lendo · desde \d/)).toBeVisible();
    await expect(opcoes.and(page.locator("[aria-pressed=true]"))).toHaveText(["Lendo"]);
  });

  await test.step("pausar um livro em andamento", async () => {
    await mudarPara(page, "Pausado");
    await expect(status(page, /^Pausado · desde \d/)).toBeVisible();
  });

  await test.step("concluir: depois, só dá para desmarcar", async () => {
    await mudarPara(page, "Concluído");
    await expect(status(page, /^Concluído · em \d/)).toBeVisible();
    await expect(opcoes).toHaveText(["Concluído", "Desmarcar conclusão"]);
    await page.getByRole("button", { name: "Desmarcar conclusão" }).click();
    // A pergunta com o XP que sai está em xp.spec.ts (QL-05).
    await esperarGravar(page, () => page.getByRole("dialog", { name: "Desmarcar conclusão" }).getByRole("button", { name: "Desmarcar", exact: true }).click());
    await expect(status(page, /^Lendo · desde \d/)).toBeVisible();
  });

  await test.step("o Backlog mostra o status novo", async () => {
    await page.getByRole("link", { name: "Backlog", exact: true }).first().click();
    await expect(page).toHaveURL(/\/backlog$/);
    await page.getByRole("link", { name: "Ver em andamento" }).click();
    await expect(page.getByRole("link", { name: /^Duna, livro, Frank Herbert · 1965, Lendo · desde/ })).toBeVisible();
  });
});

test("backlog: o endereço de um item que não está no meu backlog dá Item não encontrado", async ({ page }) => {
  await criarContaConfirmada(page);
  await page.goto("/backlog/tmdb-filme-438631");
  await expect(page.getByText("Item não encontrado")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir para o Backlog" })).toHaveAttribute("href", "/backlog");
});
