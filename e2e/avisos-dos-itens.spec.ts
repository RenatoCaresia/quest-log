import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { comoAntesDosAvisos, darXp, porNoBacklog } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// Os avisos dos itens do Perfil (QL-13): docs/features/ql-13-perfil.feature, fatia 10. As frases e as marcas ficam nos
// testes de unidade e no pgTAP; aqui, o caminho: o aviso de quem já tinha direito, a comemoração e o "Novo".

const janela = (page: Page) => page.getByRole("dialog", { name: "Editar perfil" });
const novo = (page: Page, texto: string) => page.getByText(texto, { exact: true });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

test("avisos dos itens: no Início uma vez só, na comemoração, e o Novo em Editar perfil", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  // Arrange: a 500 XP do nível 8, contando os 500 do Matrix, com o avatar Fita e a moldura Carretel de antes dos avisos.
  const email = await criarContaConfirmada(page);
  darXp(email, 27_000);
  comoAntesDosAvisos(email);
  porNoBacklog(email, [{ titulo: "Farol de Zinco", midia: "filme", status: "em_andamento" }, { titulo: "Matrix", midia: "filme", status: "concluido" }]);

  await test.step("quem já tinha direito vê quantos ganhou, uma vez só", async () => {
    await page.goto("/inicio");
    await expect(novo(page, "Você já ganhou 2 itens para o seu perfil")).toBeVisible();
    await semViolacoes(page);
    await page.waitForLoadState("networkidle");
    await page.reload();
    await expect(page.getByRole("heading", { name: "Em andamento" })).toBeVisible();
    await expect(novo(page, "Você já ganhou 2 itens para o seu perfil")).toHaveCount(0);
  });

  await test.step("concluir chega ao nível 8, e a comemoração diz o que é novo", async () => {
    await page.getByRole("link", { name: /Farol de Zinco/ }).first().click();
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    await expect(novo(page, "Novo no seu perfil: fundo Locadora")).toBeVisible({ timeout: 15_000 });
    await semViolacoes(page);
  });

  await test.step("o caminho abre Editar perfil no Fundo, com o Novo", async () => {
    await page.getByRole("link", { name: "Editar perfil" }).click();
    await expect(janela(page).getByRole("tab", { name: "Fundo" })).toHaveAttribute("aria-selected", "true");
    await expect(janela(page).getByRole("radio", { name: "Locadora, novo, Nível 8", exact: true })).toBeEnabled();
    await expect(janela(page).getByRole("tab", { name: "Avatar, com item novo" })).toBeVisible();
    await semViolacoes(page);
    await page.waitForLoadState("networkidle");
    await janela(page).getByRole("button", { name: "Cancelar" }).click();
    await expect(page).toHaveURL(/\/perfil$/);
  });

  await test.step("na visita seguinte, o que já foi visto não é mais novo, e o Início não repete o aviso", async () => {
    await page.reload();
    await page.getByRole("button", { name: "Editar perfil" }).click();
    await expect(janela(page).getByRole("tab", { name: "Moldura, com item novo" })).toBeVisible();
    await janela(page).getByRole("tab", { name: "Fundo", exact: true }).click();
    await expect(janela(page).getByRole("radio", { name: "Locadora, Nível 8", exact: true })).toBeEnabled();
    await page.goto("/inicio");
    await expect(page.getByRole("heading", { name: "Nada em andamento" })).toBeVisible();
    await expect(page.getByText(/no seu perfil|para o seu perfil/)).toHaveCount(0);
  });
});
