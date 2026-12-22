import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, desmarcarAConclusao, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { criarQuestEMeta, porNoBacklog, type ObraDeTeste } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// Minha trajetória e Metas e quests no Perfil (QL-13): docs/features/ql-13-perfil.feature, fatias 5 e 6.

/** Um livro que, na Open Library de mentira, tem 605 páginas. */
const DUNA: ObraDeTeste = { id: "ol-OL893414W", titulo: "Duna", midia: "livro", status: "em_andamento", paginas: 605 };
const EM_2024: ObraDeTeste[] = [
  { titulo: "Órbita Zero", midia: "filme", status: "concluido", dia: "2024-03-03", nota: 9 },
  { titulo: "Ruptura", midia: "serie", status: "concluido", dia: "2024-03-20" },
];

const trajetoria = (page: Page) => page.getByRole("region", { name: "Minha trajetória" });
const midia = (page: Page, nome: string) => trajetoria(page).getByRole("group", { name: "Mídia" }).getByRole("button", { name: nome });
const metasEQuests = (page: Page) => page.getByRole("region", { name: "Metas e quests" });
const capas = (page: Page) => trajetoria(page).getByRole("list", { name: /^Obras de/ }).getByRole("link");
const voltarAoPerfil = (page: Page) => page.getByRole("link", { name: "Perfil", exact: true }).filter({ hasText: "←" }).click();

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}

test("perfil: a conta vazia mostra o nível 1 e os convites da trajetória e das quests, e nada de conquistas", async ({ page }) => {
  await criarContaConfirmada(page);
  await page.goto("/perfil");

  await expect(page.getByRole("region", { name: "Cartão de identidade" })).toContainText("Nível 1, Aprendiz, 0 XP no total");
  await expect(trajetoria(page).getByText("Cada obra que você concluir vira uma fita nesta estante, no mês em que ela terminou.")).toBeVisible();
  await expect(trajetoria(page).getByRole("button")).toHaveCount(0);
  await expect(metasEQuests(page).getByRole("link", { name: "Criar a primeira" })).toHaveAttribute("href", "/quests");
  // Antes da primeira descoberta, nada conta que elas existem (docs/features/ql-06-conquistas.feature).
  await expect(page.locator("main")).not.toContainText(/conquista/i);
  await semViolacoes(page);
});

test("perfil: a trajetória junta o que terminou em cada mês e segue o que muda na ficha", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  porNoBacklog(await criarContaConfirmada(page), [DUNA, ...EM_2024]);
  await page.goto("/perfil");

  await test.step("março de 2024 já vem aberto, com as duas obras", async () => {
    await expect(midia(page, "Tudo")).toContainText("2");
    await expect(trajetoria(page).getByRole("button", { name: "Março de 2024: 1 filme, 1 série" })).toHaveAttribute("aria-pressed", "true");
    await expect(capas(page)).toHaveText(["Ruptura", /^Órbita Zero.*4,5$/]);
  });

  await test.step("só os filmes, com as notas e o backlog de agora", async () => {
    await midia(page, "Filmes").click();
    await expect(capas(page)).toHaveText([/^Órbita Zero/]);
    await trajetoria(page).getByRole("button", { name: "Ver mais números" }).click();
    await expect(trajetoria(page).getByText("Nota 4,5: 1 obra")).toBeAttached();
    await semViolacoes(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await midia(page, "Tudo").click();
  });

  await test.step("ler até a página 120 e concluir põe o livro na estante, com as páginas", async () => {
    const atualmente = page.getByRole("region", { name: "Atualmente" });
    await atualmente.getByRole("textbox").fill("120");
    await esperarGravar(page, () => atualmente.getByRole("button", { name: "Salvar a página de Duna" }).click());
    await atualmente.getByRole("link", { name: "Abrir a ficha de Duna" }).click();
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como lido"));
    await voltarAoPerfil(page);
    await expect(midia(page, "Tudo")).toContainText("3");
    await expect(midia(page, "Livros")).toContainText("120 páginas");
    // Sem escolher um mês, o aberto acompanha a última conclusão.
    await expect(capas(page)).toHaveText(["Duna"]);
  });

  await test.step("desmarcar a conclusão tira o livro da estante", async () => {
    await capas(page).click();
    await desmarcarAConclusao(page);
    await voltarAoPerfil(page);
    await expect(midia(page, "Tudo")).toContainText("2");
    await expect(capas(page)).toHaveText(["Ruptura", /^Órbita Zero/]);
  });
});

test("perfil: a quest completada volta a ficar ativa quando a obra é desmarcada", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  const email = await criarContaConfirmada(page);
  criarQuestEMeta(email, { daQuest: 1, daMeta: 4 });
  porNoBacklog(email, [{ id: "tmdb-filme-603", titulo: "Matrix", midia: "filme", status: "concluido" }]);
  const partes = metasEQuests(page).getByRole("heading", { level: 3 });
  await page.goto("/perfil");

  await test.step("a meta do ano com o andamento, e a quest entre as completadas", async () => {
    await expect(partes).toHaveText([/^Metas de \d{4}$/, "Já completadas"]);
    await expect(metasEQuests(page).getByRole("listitem").first()).toContainText("1 / 4");
    await expect(metasEQuests(page).getByRole("listitem").first()).toContainText("25%");
    await expect(metasEQuests(page).getByRole("listitem").last()).toContainText(/^Concluir 1 filme em 7 dias .*\+250 XP$/);
    await semViolacoes(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  await test.step("desmarcar o filme devolve a quest às ativas", async () => {
    await capas(page).click();
    await desmarcarAConclusao(page);
    await voltarAoPerfil(page);
    await expect(partes).toHaveText([/^Metas de \d{4}$/, "Side quests ativas"]);
    await expect(metasEQuests(page).getByRole("listitem").last()).toContainText("0 / 1");
  });

  await test.step("Gerenciar abre a tela de Quests", async () => {
    await metasEQuests(page).getByRole("link", { name: "Gerenciar as metas e as quests" }).click();
    await expect(page).toHaveURL(/\/quests$/);
    await expect(page.getByRole("heading", { name: "Quests e metas", level: 1 })).toBeVisible();
  });
});
