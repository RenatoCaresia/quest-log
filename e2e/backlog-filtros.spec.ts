import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComDunaEHades, esperarOEfeitoDaFita, mudarStatusPara } from "./apoio/backlog";

// Gerenciar o backlog, parte dos filtros (QL-04): docs/features/ql-04-backlog.feature, regra
// "os filtros de mídia, status, favoritos e ano se combinam". No computador, o status fica em
// abas; no celular, na folha "Mostrar", com o ano embaixo (decisões de 06/12/2026).

const REGRAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const noCelular = () => test.info().project.name === "celular";

/** Escolhe o status nas abas do computador ou na folha "Mostrar" do celular. */
async function escolherStatus(page: Page, status: string, quantos: number) {
  if (noCelular()) {
    await page.getByRole("button", { name: /^Mostrar: / }).click();
    const folha = page.getByRole("dialog", { name: "Mostrar" });
    await folha.getByRole("button", { name: `${status} ${quantos} ${quantos === 1 ? "item" : "itens"}` }).click();
    await expect(folha).toBeHidden();
  } else {
    await page.getByRole("group", { name: "Filtrar por status" }).getByRole("button", { name: status, exact: true }).click();
  }
}

/** Escolhe o ano de "Concluídos em": no menu da linha dos filtros no computador, na folha no celular. */
async function escolherAno(page: Page, ano: string) {
  if (noCelular()) {
    await page.getByRole("button", { name: /^Mostrar: / }).click();
    const folha = page.getByRole("dialog", { name: "Mostrar" });
    await folha.getByRole("group", { name: "Concluídos em" }).getByRole("button", { name: ano }).click();
    await folha.getByRole("button", { name: "Fechar" }).click();
  } else {
    await page.getByRole("button", { name: /^Concluídos em / }).click();
    await page.getByRole("listbox", { name: "Concluídos em" }).getByRole("option", { name: ano }).click();
  }
}

const cards = (page: Page) => page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem");

test("backlog: os filtros de mídia, status, favoritos e ano se combinam e voltam da página do item", { tag: "@celular" }, async ({ page }) => {
  // A jornada é longa: cria a conta, adiciona dois itens esperando o servidor e passa por sete
  // etapas. Com o servidor dividido entre os workers, passava dos 30 s; slow dá 90 s, sem repetir.
  test.slow();
  await contaComDunaEHades(page);

  await test.step("Duna concluído e Hades favorito", async () => {
    await page.goto("/backlog/ol-OL893415W");
    await mudarStatusPara(page, "Concluído");
    await page.goto("/backlog");
    await page.getByRole("button", { name: "Favorito: Hades" }).click();
    await expect(page.getByRole("button", { name: "Favorito: Hades" })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("status").filter({ hasText: /^2 itens$/ })).toBeVisible();
  });

  await test.step("Livros e Concluído mostram só os livros concluídos", async () => {
    await page.getByRole("button", { name: "Livros: 1 item" }).click();
    await escolherStatus(page, "Concluído", 1);
    await expect(page).toHaveURL(/\/backlog\?midia=livro&status=concluido$/);
    await expect(cards(page)).toHaveCount(1);
    await expect(page.getByRole("link", { name: /^Duna, livro/ })).toBeVisible();
    await expect(page.getByText("1 de 2 itens")).toBeVisible();
  });

  await test.step("a volta da página do item encontra os filtros ligados", async () => {
    await page.getByRole("link", { name: /^Duna, livro/ }).click();
    await expect(page.getByRole("heading", { name: "Duna", level: 1 })).toBeVisible();
    // O "← Backlog" da página, e não o da barra do app, que leva ao Backlog sem filtros.
    await page.getByRole("main").getByRole("link", { name: "Backlog", exact: true }).click();
    await expect(page).toHaveURL(/\/backlog\?midia=livro&status=concluido$/);
    await expect(page.getByRole("button", { name: "Livros: 1 item" })).toHaveAttribute("aria-pressed", "true");
    await expect(cards(page)).toHaveCount(1);
  });

  await test.step("Concluídos em, no ano de agora, mostra o Duna", async () => {
    const anoDeAgora = String(await page.evaluate(() => new Date().getFullYear()));
    await escolherAno(page, anoDeAgora);
    await expect(page).toHaveURL(new RegExp(`ano=${anoDeAgora}$`));
    await expect(page.getByRole("link", { name: /^Duna, livro/ })).toBeVisible();
  });

  await test.step("com Só favoritos, a combinação não tem nenhum item", async () => {
    await page.getByRole("button", { name: "Só favoritos" }).click();
    await expect(page.getByText("Nada por aqui com esses filtros.")).toBeVisible();
    await esperarOEfeitoDaFita(page);
    const axe = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
    expect(axe.violations.map((violacao) => violacao.id)).toEqual([]);
  });

  await test.step("Limpar filtros mostra tudo de novo", async () => {
    await page.getByRole("button", { name: "Limpar filtros" }).click();
    await expect(page).toHaveURL(/\/backlog$/);
    await expect(cards(page)).toHaveCount(2);
    await expect(page.getByRole("button", { name: "Tudo: 2 itens" })).toBeFocused();
  });

  await test.step("só favoritos, sem os outros filtros, mostra o Hades", async () => {
    await page.getByRole("button", { name: "Só favoritos" }).click();
    await expect(page).toHaveURL(/\/backlog\?favoritos=1$/);
    await expect(cards(page)).toHaveCount(1);
    await expect(page.getByRole("link", { name: /^Hades, jogo/ })).toBeVisible();
  });
});

test("backlog: a folha Mostrar do celular abre, fecha com Esc e devolve o foco", { tag: "@celular" }, async ({ page }) => {
  test.skip(!noCelular(), "A folha é do celular; no computador, o status fica em abas.");
  await contaComDunaEHades(page);
  await page.goto("/backlog");

  const botao = page.getByRole("button", { name: "Mostrar: Todos os itens" });
  await botao.click();
  const folha = page.getByRole("dialog", { name: "Mostrar" });
  await expect(folha).toBeVisible();
  await esperarOEfeitoDaFita(page);
  const axe = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
  expect(axe.violations.map((violacao) => violacao.id)).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(folha).toBeHidden();
  await expect(botao).toBeFocused();
  await expect(botao).toHaveAttribute("aria-expanded", "false");
});
