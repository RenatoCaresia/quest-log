import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarGravar, esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// As quests e as metas ativas no Início (QL-08):
// docs/features/ql-08-inicio-e-perfil.feature. As quests e as metas gravam no Supabase local.

// O ano de hoje no fuso do navegador, que é o que a conta guarda.
const ANO = new Date().getFullYear();
// "até 8 de janeiro" ou "até 8 de janeiro de 2027": as datas dependem do dia em que o teste roda.
const DATA = String.raw`até \d{1,2}º? de [a-zç]+(?: de \d{4})?`;
// "faltam 16 dias, até 31 de dezembro", ou "termina hoje, às 23:59" em 31 de dezembro.
const PRAZO_DA_META = String.raw`(?:faltam? \d+ dias?, até 31 de dezembro|termina hoje, às 23:59)`;

const quests = (page: Page) => page.getByRole("region", { name: "Quests" });
const resumo = (page: Page) => page.getByRole("region", { name: "Seu resumo" });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("início: sem quest ativa, convida a criar uma; só o nível leva ao Perfil", async ({ page }) => {
  await criarContaConfirmada(page);

  await test.step("em Quests, Nenhuma quest ativa e o Criar uma quest", async () => {
    await expect(quests(page).getByText("Nenhuma quest ativa")).toBeVisible();
    await expect(quests(page).getByRole("link", { name: "Criar uma quest" })).toHaveAttribute("href", "/quests");
  });

  await test.step("o resumo saiu da tela e do cartão de nível", async () => {
    await expect(page.getByRole("link", { name: "Meu início", exact: true })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("link", { name: "Amigos", exact: true })).toHaveAttribute("href", "/inicio/amigos");
    await expect(resumo(page)).toHaveCount(0);
    const cartao = page.getByRole("region", { name: "Seu nível" }).getByRole("link");
    await expect(cartao).not.toHaveAccessibleName(/no backlog/);
    await expect(cartao).toBeVisible();
    await expect(quests(page).getByRole("link", { name: "Ver todas" })).toHaveCount(0);
    await semViolacoes(page);
    await cartao.click();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByRole("heading", { name: "Seu perfil", level: 1 })).toBeVisible();
  });
});

test("início: a quest e a meta ativas aparecem com a barra, a quest antes, e tocar abre as Quests", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await criarContaConfirmada(page);

  await test.step("criar uma quest de 2 filmes em 7 dias e a meta de 24 livros", async () => {
    await page.goto("/quests");
    await page.getByRole("button", { name: "+ Nova quest" }).click();
    await page.locator(".opcao-de-midia", { hasText: /^Filme$/ }).click();
    const contador = page.getByRole("group", { name: "Quantidade" });
    // A quantidade começa em 3: o − desce até 2.
    await contador.getByRole("button", { name: "Diminuir a quantidade" }).click();
    await expect(contador.locator("output")).toHaveText("2");
    await page.getByLabel("Prazo em dias").fill("7");
    await esperarGravar(page, () => page.getByRole("button", { name: "Criar quest" }).click());
    await page.getByRole("button", { name: `+ Criar meta de livros de ${ANO}` }).click();
    await page.getByLabel(`Quantidade de livros em ${ANO}`).fill("24");
    await esperarGravar(page, () => page.getByRole("button", { name: "Criar meta", exact: true }).click());
  });

  await test.step("o Início mostra a quest e depois a meta, com o que o leitor de tela ouve nas Quests", async () => {
    await page.goto("/inicio");
    const links = quests(page).getByRole("list").getByRole("link");
    await expect(links).toHaveCount(2);
    await expect(links.nth(0)).toHaveAccessibleName(new RegExp(`^Concluir 2 filmes em 7 dias, ativa, 0 de 2, faltam 6 dias, ${DATA}, recompensa de 500 XP$`));
    await expect(links.nth(1)).toHaveAccessibleName(new RegExp(`^Ler 24 livros, ativa, 0 de 24, ${PRAZO_DA_META}, recompensa de [\\d.]+ XP, 0 páginas lidas$`));
    await expect(quests(page).getByRole("listitem").nth(0)).toContainText("0 / 2");
    await expect(quests(page).getByRole("listitem").nth(1)).toContainText("0 / 24");
    await expect(quests(page).getByRole("link", { name: "Ver todas" })).toHaveAttribute("href", "/quests");
    await semViolacoes(page);
  });

  await test.step("tocar na quest abre a tela de Quests", async () => {
    await quests(page).getByRole("list").getByRole("link").first().click();
    await expect(page).toHaveURL(/\/quests$/);
    await expect(page.getByRole("heading", { name: "Side quests · 1 de 3 ativas" })).toBeVisible();
  });
});
