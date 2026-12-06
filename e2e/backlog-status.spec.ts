import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { criarContaConfirmada } from "./apoio/conta";

// Gerenciar o backlog, parte do status (QL-04): docs/features/ql-04-backlog.feature.
// A busca é simulada, como em busca.spec.ts; o resto passa pelo Supabase local de verdade.

const DUNA = { id: "ol-OL893415W", midia: "livro", titulo: "Duna", tituloOriginal: null, ano: 1965, autoria: "Frank Herbert", capa: null, nota: null };

/** Uma conta nova, com o livro "Duna" adicionado pelo primeiro acesso. */
async function contaComDuna(page: Page) {
  await criarContaConfirmada(page, undefined, { primeiroAcesso: "ficar" });
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: [DUNA], foraDoAr: [] } }));
  await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
  await page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: "Adicionar Duna (livro) ao backlog" }).click();
  await expect(page.getByText("1 de 3 · faltam 2")).toBeVisible();
}

async function mudarPara(page: Page, opcao: string) {
  await page.getByRole("button", { name: "Mudar status" }).click();
  await page.getByRole("list", { name: "Mudar para" }).getByRole("button", { name: opcao }).click();
}

const status = (page: Page, texto: RegExp) => page.getByRole("article").getByText(texto);

test("backlog: o card abre a página do item, e o status muda só pela tabela", async ({ page }) => {
  await contaComDuna(page);

  await test.step("o card do Backlog abre a página do item", async () => {
    await page.goto("/backlog");
    await page.getByRole("link", { name: /^Duna, livro, Frank Herbert · 1965, Quero · desde/ }).click();
    await expect(page).toHaveURL(/\/backlog\/ol-OL893415W$/);
    await expect(page.getByRole("heading", { name: "Duna", level: 1 })).toBeVisible();
    await expect(status(page, /^Quero · desde \d/)).toBeVisible();
  });

  await test.step("de Quero: Lendo, Concluído e Abandonado, sem Pausado", async () => {
    await page.getByRole("button", { name: "Mudar status" }).click();
    await expect(page.getByRole("list", { name: "Mudar para" }).getByRole("button")).toHaveText(["Lendo", "Concluído", "Abandonado"]);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.map((violacao) => violacao.id)).toEqual([]);
    await page.getByRole("list", { name: "Mudar para" }).getByRole("button", { name: "Lendo" }).click();
    await expect(status(page, /^Lendo · desde \d/)).toBeVisible();
  });

  await test.step("pausar um livro em andamento", async () => {
    await mudarPara(page, "Pausado");
    await expect(status(page, /^Pausado · desde \d/)).toBeVisible();
  });

  await test.step("concluir: depois, só dá para desmarcar", async () => {
    await mudarPara(page, "Concluído");
    await expect(status(page, /^Concluído · em \d/)).toBeVisible();
    await page.getByRole("button", { name: "Mudar status" }).click();
    await expect(page.getByRole("list", { name: "Mudar para" }).getByRole("button")).toHaveText(["Desmarcar conclusão"]);
    await page.getByRole("button", { name: "Desmarcar conclusão" }).click();
    await expect(status(page, /^Lendo · desde \d/)).toBeVisible();
  });

  await test.step("o Backlog mostra o status novo", async () => {
    await page.getByRole("link", { name: "Backlog", exact: true }).first().click();
    await expect(page).toHaveURL(/\/backlog$/);
    await expect(page.getByRole("link", { name: /^Duna, livro, Frank Herbert · 1965, Lendo · desde/ })).toBeVisible();
  });
});

test("backlog: o endereço de um item que não está no meu backlog dá Item não encontrado", async ({ page }) => {
  await criarContaConfirmada(page);
  await page.goto("/backlog/tmdb-filme-438631");
  await expect(page.getByText("Item não encontrado")).toBeVisible();
  await expect(page.getByRole("link", { name: "Ir para o Backlog" })).toHaveAttribute("href", "/backlog");
});
