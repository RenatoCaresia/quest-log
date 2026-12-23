import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { completarAMetaDeLivros, criarQuestEMeta, darXp, fazerAmizade, porNoBacklog } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// Os itens que se ganham no Perfil (QL-13): docs/features/ql-13-perfil.feature, fatia 9. As combinações de cada
// condição ficam no pgTAP; aqui, o caminho: ganhar, ver o que falta, vestir e aparecer para um amigo.

const cartao = (page: Page) => page.getByRole("region", { name: "Cartão de identidade" });
const janela = (page: Page) => page.getByRole("dialog", { name: "Editar perfil" });
const opcao = (page: Page, nome: string) => janela(page).getByRole("radio", { name: nome, exact: true });
const aba = (page: Page, nome: string) => janela(page).getByRole("tab", { name: nome });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}

test("itens do perfil: completar uma quest destranca a moldura, e o que visto aparece para um amigo", { tag: "@celular" }, async ({ page, browser }) => {
  test.slow();
  const outra = await browser.newContext();
  try {
    // Arrange: a Ana está no nível 8, completou uma meta de 4 livros e tem uma quest de um filme quase pronta.
    const doBruno = await outra.newPage();
    const [ana, bruno] = [await criarContaConfirmada(page), await criarContaConfirmada(doBruno)];
    darXp(ana, 28_000);
    completarAMetaDeLivros(ana, 4);
    criarQuestEMeta(ana, { daQuest: 1, daMeta: 40 });
    porNoBacklog(ana, [{ titulo: "Farol de Zinco", midia: "filme", status: "em_andamento" }]);
    fazerAmizade({ email: ana, nome: "Ana" }, { email: bruno, nome: "Bruno" });

    await test.step("antes da quest, a moldura Película está trancada, com o que falta", async () => {
      await page.goto("/perfil");
      await cartao(page).getByRole("button", { name: "Editar perfil" }).click();
      await aba(page, "Moldura").click();
      await expect(opcao(page, "Carretel, novo, Nível 5")).toBeEnabled();
      await expect(opcao(page, "Película, trancado, Complete uma quest")).toBeDisabled();
      await semViolacoes(page);
      await page.keyboard.press("Escape");
    });

    await test.step("concluir o filme completa a quest e destranca a moldura", async () => {
      await page.getByRole("region", { name: "Atualmente" }).getByRole("link", { name: /Farol de Zinco/ }).first().click();
      await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
      await page.goto("/perfil");
      await cartao(page).getByRole("button", { name: "Editar perfil" }).click();
      await aba(page, "Moldura").click();
      await janela(page).getByText("Película", { exact: true }).click();
      await expect(opcao(page, "Película, novo, Primeira quest")).toBeChecked();
    });

    await test.step("o fundo e o título que ganhei, com a prévia, e salvar", async () => {
      await aba(page, "Fundo").click();
      await expect(opcao(page, "Farol, trancado, Chegue ao nível 15")).toBeDisabled();
      await janela(page).getByText("Locadora", { exact: true }).click();
      await aba(page, "Título").click();
      await janela(page).getByText("Rato de Sebo", { exact: true }).click();
      await expect(janela(page).getByRole("region", { name: "Prévia do cartão" })).toContainText("Nível 8, Rato de Sebo");
      await semViolacoes(page);
      await janela(page).getByRole("button", { name: "Salvar" }).click();
      await expect(janela(page)).toHaveCount(0);
      await page.reload();
      await expect(cartao(page)).toContainText("Nível 8, Rato de Sebo");
      await expect(cartao(page).locator("[data-fundo]")).toHaveAttribute("data-fundo", "locadora");
      await expect(cartao(page).locator("[data-moldura]")).toHaveAttribute("data-moldura", "pelicula");
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });

    await test.step("o Bruno vê o mesmo no cartão da Ana", async () => {
      await doBruno.goto("/inicio/amigos");
      await doBruno.getByRole("button", { name: "Adicionar amigos" }).first().click();
      const pessoas = doBruno.getByRole("dialog", { name: "Adicionar amigos" });
      await pessoas.getByRole("button", { name: /^Amigos/ }).click();
      await pessoas.getByRole("button", { name: "Ver Ana" }).click();
      await doBruno.getByRole("dialog", { name: "Amizade" }).getByRole("button", { name: "Ver perfil" }).click();
      const daAna = doBruno.getByRole("dialog", { name: "Ana", exact: true }).getByRole("region", { name: "Prévia do cartão" });
      await expect(daAna).toContainText("Nível 8, Rato de Sebo");
      await expect(daAna.locator("[data-fundo]")).toHaveAttribute("data-fundo", "locadora");
      await semViolacoes(doBruno);
    });
  } finally {
    await outra.close();
  }
});
