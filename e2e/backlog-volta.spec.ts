import { expect, test, type Page } from "@playwright/test";
import { esperarGravar, mudarStatusPara } from "./apoio/backlog";
import { encherOBacklog } from "./apoio/banco";
import { criarContaConfirmada, emailNovo } from "./apoio/conta";

// A volta da ficha ao mesmo ponto do Backlog: docs/features/ql-04-backlog.feature, regra "a volta
// da ficha devolve o ponto da lista" (15/12/2026).

const QUANTOS = 40;

const card = (page: Page, numero: string) => page.getByRole("link", { name: new RegExp(`^Filme ${numero}, filme`) });

/** A altura do card na janela, depois que a animação de entrada termina. */
async function alturaNaJanela(page: Page, numero: string) {
  // Só a dos cards: os carretéis da barra do celular giram sem parar.
  await page.waitForFunction(() =>
    [...document.querySelectorAll(".item-do-backlog")].every((item) => item.getAnimations().every((animacao) => animacao.playState === "finished")),
  );
  return card(page, numero).evaluate((elemento) => Math.round(elemento.getBoundingClientRect().top));
}

/** O "← Backlog" da ficha, e não o da barra do app. */
const voltar = (page: Page) => page.getByRole("main").getByRole("link", { name: "Backlog", exact: true }).click();

test("backlog: a volta da ficha devolve o ponto da lista, e a barra do app começa do alto", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  const email = emailNovo();
  await criarContaConfirmada(page, email);
  encherOBacklog(email, QUANTOS);
  await page.goto("/backlog?status=em_andamento");
  await expect(page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem")).toHaveCount(QUANTOS);
  let antes = 0;

  await test.step("pelo ← Backlog, o card fica na mesma altura da tela, com o foco", async () => {
    await card(page, "20").scrollIntoViewIfNeeded();
    antes = await alturaNaJanela(page, "20");
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
    await card(page, "20").click();
    await expect(page.getByRole("heading", { name: "Filme 20", level: 1 })).toBeVisible();
    await voltar(page);
    await expect(card(page, "20")).toBeFocused();
    expect(Math.abs((await alturaNaJanela(page, "20")) - antes)).toBeLessThanOrEqual(1);
  });

  await test.step("pelo voltar do navegador, também", async () => {
    await card(page, "20").click();
    await expect(page.getByRole("heading", { name: "Filme 20", level: 1 })).toBeVisible();
    await page.goBack();
    await expect(card(page, "20")).toBeFocused();
    expect(Math.abs((await alturaNaJanela(page, "20")) - antes)).toBeLessThanOrEqual(1);
  });

  await test.step("pausado, o Filme 20 sai do filtro: o aviso explica, à vista, e o 21 fica no lugar", async () => {
    await card(page, "20").click();
    await esperarGravar(page, () => mudarStatusPara(page, "Pausado"));
    await voltar(page);
    await expect(page).toHaveURL(/\/backlog\?status=em_andamento$/);
    const aviso = page.getByRole("status").filter({ hasText: "Filme 20 foi para Pausados" });
    await expect(aviso).toBeInViewport({ ratio: 1 });
    await expect(card(page, "20")).toHaveCount(0);
    await expect(card(page, "21")).toBeFocused();
    expect(Math.abs((await alturaNaJanela(page, "21")) - antes)).toBeLessThanOrEqual(1);
    await aviso.getByRole("button", { name: "Fechar o aviso" }).click();
    await expect(aviso).toHaveCount(0);
  });

  await test.step("pela barra do app, o Backlog começa do alto", async () => {
    await card(page, "21").click();
    await expect(page.getByRole("heading", { name: "Filme 21", level: 1 })).toBeVisible();
    // Pelo Início: no celular, a fita do Backlog já está acesa na ficha, e tocar nela não navega.
    const barra = page.getByRole("navigation", { name: "Principal" });
    await barra.getByRole("link", { name: "Início" }).click();
    await expect(page).toHaveURL(/\/inicio$/);
    await barra.getByRole("link", { name: "Backlog" }).click();
    await expect(page.getByText("Sua lista está vazia.")).toBeVisible();
    await expect(card(page, "21")).toHaveCount(0);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
  });
});
