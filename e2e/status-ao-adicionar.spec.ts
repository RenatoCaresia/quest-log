import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarATelaParar, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, medir } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// Adicionar já com um status e trocar sem sair da Busca (QL-03): docs/features/ql-03-adicionar.feature.
// A busca é simulada; o título, o XP e o Desfazer são gravados de verdade no Supabase local.

const REGRAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const titulo = (id: string, midia: string, nome: string, ano: number) => ({ id, midia, titulo: nome, tituloOriginal: null, ano, autoria: null, capa: null, nota: 4.2 });
const RESULTADOS = [
  titulo("igdb-113112", "jogo", "Hades", 2020),
  titulo("tmdb-filme-438631", "filme", "Duna", 2021),
  titulo("tmdb-filme-603", "filme", "Matrix", 1999),
  titulo("ol-OL893414W", "livro", "Duna", 1965),
];

/** Uma conta nova na Busca, com os quatro resultados na tela. */
async function buscar(page: Page) {
  await criarContaConfirmada(page);
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: RESULTADOS, foraDoAr: [] } }));
  await page.goto("/busca?q=teste");
  await expect(page.getByRole("list", { name: "Fitas encontradas" }).getByRole("listitem")).toHaveCount(4);
}

const linha = (page: Page, posicao: number) => page.getByRole("list", { name: "Fitas encontradas" }).getByRole("listitem").nth(posicao);

/** Abre a seta de uma linha e escolhe um status, esperando gravar. */
async function escolher(page: Page, posicao: number, status: string) {
  await linha(page, posicao).getByRole("button", { name: /com outro status$|^Mudar o status de/ }).click();
  await esperarGravar(page, () => page.getByRole("menuitem", { name: status }).click());
}

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarATelaParar(page);
  await esperarOTitulo(page);
  const axe = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
  expect(axe.violations.map((violacao) => violacao.id)).toEqual([]);
}

test("status ao adicionar: começar, concluir, comemorar, desfazer e trocar pela Busca", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await buscar(page);
  const noComputador = test.info().project.name === "chromium";
  const menu = page.getByRole("menu");

  await test.step("a seta abre os status do jogo, sem Pausado, inteira na tela", async () => {
    await linha(page, 0).getByRole("button", { name: "Adicionar Hades (jogo) com outro status" }).click();
    await expect(menu.getByRole("menuitem")).toHaveText(["Jogando", "Concluído", "Abandonado"]);
    await expect(menu.getByRole("menuitem", { name: "Jogando" })).toBeFocused();
    await expect(menu.getByRole("menuitem", { name: "Abandonado" })).toBeInViewport({ ratio: 1 });
    expect((await medir(menu.getByRole("menuitem", { name: "Jogando" }))).height).toBeGreaterThanOrEqual(44);
    await semViolacoes(page);
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });

  await test.step("concluir o primeiro jogo sobe de nível, e a comemoração aparece por cima da Busca", async () => {
    await escolher(page, 0, "Concluído");
    const comemoracao = page.getByRole("dialog", { name: "Hades: Jogo concluído" });
    const resultado = comemoracao.getByRole("heading", { name: "Jogo concluído" });
    await expect(resultado).toBeFocused();
    await expect(resultado).toHaveAccessibleDescription("+2.000 XP, Você chegou ao nível 2");
    await expect(comemoracao.locator(".comemoracao")).not.toHaveAttribute("data-animando", "true");
    await semViolacoes(page);
    await comemoracao.getByRole("button", { name: "Voltar à Busca" }).click();
    await expect(comemoracao).toBeHidden();
    await expect(page).toHaveURL(/\/busca/);
    await expect(linha(page, 0).getByRole("link")).toBeFocused();
    await expect(linha(page, 0).getByText("No backlog · Concluído").first()).toBeVisible();
    // No computador, o nível da barra acompanha, sem recarregar.
    if (noComputador) await expect(page.getByRole("link", { name: /^Seu perfil/ })).toHaveText(/NÍVEL 2,\s*2\.000 XP/);
    // Um concluído se muda pela ficha: desmarcar tira XP.
    await expect(linha(page, 0).getByRole("button")).toHaveCount(0);
  });

  await test.step("um concluído simples só mostra o XP no aviso, e o Desfazer o devolve", async () => {
    await escolher(page, 1, "Concluído");
    const aviso = page.getByRole("status").filter({ hasText: "Duna entrou no backlog como Concluído." });
    await expect(aviso).toContainText("+500 XP");
    await expect(aviso.getByRole("link", { name: "Dar nota" })).toHaveAttribute("href", "/backlog/tmdb-filme-438631?de=busca");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    // A mudança de XP atualiza a página. O Next pode tirar o título durante a troca.
    if (noComputador) await expect(page.getByRole("link", { name: /^Seu perfil/ })).toHaveText(/2\.500 XP/);
    await semViolacoes(page);
    await esperarGravar(page, () => aviso.getByRole("button", { name: "Desfazer" }).click());
    if (noComputador) await expect(page.getByRole("link", { name: /^Seu perfil/ })).toHaveText(/2\.000 XP/);
    await expect(linha(page, 1).getByRole("button", { name: "Adicionar Duna (filme) ao backlog" })).toBeVisible();
  });

  await test.step("o toque simples entra como Quero, e a seta do selo troca na hora", async () => {
    await esperarGravar(page, () => linha(page, 2).getByRole("button", { name: "Adicionar Matrix (filme) ao backlog" }).click());
    await escolher(page, 2, "Assistindo");
    await expect(linha(page, 2).getByText("No backlog · Assistindo").first()).toBeVisible();
    await expect(page.getByText("Matrix mudou para Assistindo.")).toBeVisible();
  });

  await test.step("no banco: o XP só do jogo, e os dois títulos com o status de cada um", async () => {
    await page.goto("/perfil");
    await expect(page.getByRole("main")).toContainText("2.000 XP");
    await page.goto("/backlog/igdb-113112");
    await expect(page.getByRole("article").getByText(/^Concluído · em \d/)).toBeVisible();
    await page.goto("/backlog/tmdb-filme-603");
    await expect(page.getByRole("article").getByText(/^Assistindo · desde \d/)).toBeVisible();
    await page.goto("/backlog/tmdb-filme-438631");
    await expect(page.getByRole("article")).toHaveCount(0);
  });
});

test("status ao adicionar: um livro que entra como Lendo já traz o total de páginas da fonte", async ({ page }) => {
  await buscar(page);

  // Act
  await escolher(page, 3, "Lendo");
  await page.goto("/backlog/ol-OL893414W");

  // Assert: as fontes de mentira respondem, como ao começar pela ficha
  await page.getByRole("button", { name: "Corrigir total de páginas" }).click();
  await expect(page.getByLabel("Total de páginas")).toHaveValue("605");
});

test("status ao adicionar: no primeiro acesso, um concluído comemora e libera o Início", async ({ page }) => {
  await criarContaConfirmada(page, undefined, { primeiroAcesso: "ficar" });
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: RESULTADOS, foraDoAr: [] } }));
  await page.getByRole("searchbox").first().fill("teste");
  await expect(page.getByRole("list", { name: "Fitas encontradas" }).getByRole("listitem")).toHaveCount(4);

  await test.step("a comemoração aparece sem sair da tela", async () => {
    await escolher(page, 0, "Concluído");
    await page.getByRole("dialog", { name: "Hades: Jogo concluído" }).getByRole("button", { name: "Voltar à Busca" }).click();
    await expect(page).toHaveURL(/\/primeiro-acesso/);
    await expect(page.getByText("Pronto! Com um concluído, o Início já está liberado.").first()).toBeVisible();
  });

  await test.step("e o Início abre, sem voltar ao primeiro acesso", async () => {
    await page.getByRole("link", { name: "Ir para o Início" }).click();
    await expect(page).toHaveURL(/\/inicio/);
  });
});
