import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, desmarcarAConclusao, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { darDescobertas, porNoBacklog, type ObraDeTeste } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// A atividade recente e o histórico completo (QL-13): docs/features/ql-13-perfil.feature, fatia 8.

const atividade = (page: Page) => page.getByRole("region", { name: "Atividade recente" });
const filtro = (page: Page, nome: string) => page.getByRole("group", { name: "Mostrar" }).getByRole("button", { name: nome });
const linhas = (page: Page) => page.getByRole("main").getByRole("listitem");
const dia = (page: Page, nome: string) => page.getByRole("main").getByRole("list", { name: nome });

/** 30 filmes de 2019, um por dia: com eles, o histórico passa de 24 linhas. */
const DE_2019: ObraDeTeste[] = Array.from({ length: 30 }, (_, i) => ({
  titulo: `Filme ${String(i + 1).padStart(2, "0")}`, midia: "filme", status: "concluido", dia: `2019-03-${String(30 - i).padStart(2, "0")}`,
}));

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}
const semRolarDeLado = async (page: Page) =>
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);

test("histórico: a conta nova começa no dia em que entrou, e concluir e desmarcar mudam a atividade", async ({ page }) => {
  test.slow();
  porNoBacklog(await criarContaConfirmada(page), [{ titulo: "Farol de Sal", midia: "filme", status: "em_andamento" }]);
  await page.goto("/perfil");

  await test.step("só a entrada, em Hoje", async () => {
    await expect(atividade(page).getByRole("list", { name: "Hoje" }).getByRole("listitem")).toHaveText([/Você entrou no Quest Log.*Sua história começa aqui/]);
    await expect(atividade(page).getByRole("link")).toHaveCount(0);
  });

  await test.step("concluir põe o filme na atividade", async () => {
    await page.getByRole("region", { name: "Atualmente" }).getByRole("link", { name: "Abrir a ficha de Farol de Sal" }).first().click();
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    await page.goto("/perfil");
    await expect(atividade(page).getByRole("listitem")).toHaveText([/Farol de Sal.*Assistiu ao filme/, /Você entrou/]);
  });

  await test.step("desmarcar tira", async () => {
    await atividade(page).getByRole("link", { name: /^Farol de Sal/ }).click();
    await desmarcarAConclusao(page);
    await page.goto("/perfil");
    await expect(atividade(page).getByRole("listitem")).toHaveText([/Você entrou/]);
  });
});

test("histórico: do Perfil ao histórico completo, com os filtros e a volta da ficha ao mesmo ponto", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  const email = await criarContaConfirmada(page);
  porNoBacklog(email, [{ titulo: "Farol de Sal", midia: "filme", status: "concluido", nota: 9 }, ...DE_2019]);
  darDescobertas({ email, descobertas: [{ nome: "Três Portas", em: "2026-01-20T15:00:00Z" }] });
  await page.goto("/perfil");

  await test.step("no Perfil, as 7 últimas, com a nota na linha da conclusão", async () => {
    await expect(atividade(page).getByRole("listitem")).toHaveCount(7);
    await expect(atividade(page).getByRole("link", { name: /^Farol de Sal Assistiu ao filme\s?, nota 4,5$/ })).toBeVisible();
    await expect(atividade(page).getByRole("list", { name: "Hoje" })).toContainText("Subiu de nível");
    await semViolacoes(page);
    await semRolarDeLado(page);
    await atividade(page).getByRole("link", { name: "Histórico completo" }).click();
    await expect(page.getByRole("heading", { name: "Histórico", level: 1 })).toBeVisible();
  });

  await test.step("24 linhas, e o filme de 2019 no dia que a pessoa disse", async () => {
    await expect(linhas(page)).toHaveCount(24);
    await expect(dia(page, "30 de março de 2019")).toContainText("Filme 01");
    await semViolacoes(page);
    await semRolarDeLado(page);
  });

  await test.step("as conquistas, só elas", async () => {
    await filtro(page, "Conquistas").click();
    await expect(linhas(page)).toHaveText([/Três Portas.*Conquista Rara/]);
  });

  await test.step("um filtro sem nada diz isso", async () => {
    await filtro(page, "Metas e quests").click();
    await expect(page.getByText("Nada aqui ainda.")).toBeVisible();
  });

  await test.step("a ficha volta ao mesmo filtro, com as mesmas linhas e o foco na obra", async () => {
    await filtro(page, "Obras").click();
    await page.getByRole("button", { name: "Ver mais antigos" }).click();
    await expect(linhas(page)).toHaveCount(31);
    // O foco vai para a primeira linha nova e pode rolar a tela: só depois dele a posição fica parada.
    await expect(page.getByRole("link", { name: /^Filme 24 / })).toBeFocused();
    const obra = page.getByRole("link", { name: /^Filme 28 / });
    await obra.scrollIntoViewIfNeeded();
    const antes = await obra.evaluate((elemento) => elemento.getBoundingClientRect().top);
    await obra.click();
    await page.getByRole("main").getByRole("link", { name: "Histórico", exact: true }).click();
    await expect(filtro(page, "Obras")).toHaveAttribute("aria-pressed", "true");
    await expect(linhas(page)).toHaveCount(31);
    await expect(obra).toBeFocused();
    await expect.poll(async () => Math.abs((await obra.evaluate((elemento) => elemento.getBoundingClientRect().top)) - antes)).toBeLessThanOrEqual(1);
  });
});
