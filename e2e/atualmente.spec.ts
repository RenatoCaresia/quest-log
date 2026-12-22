import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComOsItens, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";
import { ligarConquistaDaTemporada } from "./apoio/banco";

// "Atualmente" no Perfil (QL-13, fatia 4): docs/features/ql-13-perfil.feature. As variações do passo e da
// página estão nos testes de unidade; aqui, a gravação de verdade, a volta da ficha e a descoberta.

const item = (extra: Pick<ItemDaBuscaFalsa, "id" | "midia" | "titulo">): ItemDaBuscaFalsa => ({ tituloOriginal: null, ano: 2001, autoria: null, capa: null, nota: null, ...extra });
/** Um livro que, na Open Library de mentira, tem 605 páginas. */
const DUNA = item({ id: "ol-OL893414W", midia: "livro", titulo: "Duna" });
const HADES = item({ id: "igdb-113112", midia: "jogo", titulo: "Hades" });
/** Uma série só desta rodada, com 3 temporadas, de 2, 2 e 1 episódios (e2e/apoio/fontes-falsas.mjs). */
const serieDestaRodada = () => item({ id: `tmdb-serie-98${Date.now()}${test.info().parallelIndex}`, midia: "serie", titulo: "Ilha de Vidro" });

const atualmente = (page: Page) => page.getByRole("region", { name: "Atualmente" });
const obra = (page: Page, titulo: string) => atualmente(page).getByRole("article").filter({ has: page.getByRole("heading", { name: titulo }) });
const titulos = (page: Page) => atualmente(page).getByRole("heading", { level: 3 });

async function comecar(page: Page, { id }: ItemDaBuscaFalsa, status: string) {
  await page.goto(`/backlog/${id}`);
  await esperarGravar(page, () => mudarStatusPara(page, status));
}

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}

test("atualmente: o episódio e a página se registram no Perfil, e a ordem só muda na próxima visita", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  const ilha = serieDestaRodada();
  await contaComOsItens(page, [DUNA, ilha, HADES]);
  await comecar(page, DUNA, "Lendo");
  await comecar(page, ilha, "Assistindo");
  await comecar(page, HADES, "Jogando");
  await page.goto("/perfil");

  await test.step("as três, da que começou por último, cada uma com o seu passo", async () => {
    await expect(titulos(page)).toHaveText(["Hades", "Ilha de Vidro", "Duna"]);
    await expect(obra(page, "Hades").getByText(/^Jogando desde /)).toBeVisible();
    await expect(obra(page, "Ilha de Vidro").getByText("Próximo · T1 E1")).toBeVisible();
    await expect(obra(page, "Duna").getByText("Nenhuma página registrada")).toBeVisible();
    await semViolacoes(page);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  await test.step("marcar o episódio e desfazer", async () => {
    await esperarGravar(page, () => obra(page, "Ilha de Vidro").getByRole("button", { name: "Marcar T1 E1 de Ilha de Vidro como visto" }).click());
    await expect(obra(page, "Ilha de Vidro").getByText("Próximo · T1 E2")).toBeVisible();
    await expect(obra(page, "Ilha de Vidro").getByRole("progressbar")).toHaveAttribute("aria-valuenow", "20");
    await esperarGravar(page, () => obra(page, "Ilha de Vidro").getByRole("button", { name: "Desfazer em Ilha de Vidro" }).click());
    await expect(obra(page, "Ilha de Vidro").getByText("Próximo · T1 E1")).toBeVisible();
    await expect(obra(page, "Ilha de Vidro").getByRole("status")).toHaveText("Desfeito");
  });

  await test.step("salvar a página não tira o livro do lugar", async () => {
    await obra(page, "Duna").getByRole("button", { name: "Dez páginas depois" }).click();
    await esperarGravar(page, () => obra(page, "Duna").getByRole("button", { name: "Salvar a página de Duna" }).click());
    await expect(obra(page, "Duna").getByText("Página 10 de 605")).toBeVisible();
    await expect(obra(page, "Duna").getByRole("status")).toHaveText("Salvo");
    await expect(titulos(page)).toHaveText(["Hades", "Ilha de Vidro", "Duna"]);
    await semViolacoes(page);
  });

  await test.step("a ficha mostra a mesma página, e a volta traz o livro em primeiro, sem o Desfazer", async () => {
    await atualmente(page).getByRole("link", { name: "Abrir a ficha de Duna" }).click();
    await expect(page.getByText("Página 10 de 605")).toBeVisible();
    await page.getByRole("link", { name: "Perfil", exact: true }).filter({ hasText: "←" }).click();
    await expect(titulos(page)).toHaveText(["Duna", "Ilha de Vidro", "Hades"]);
    await expect(obra(page, "Duna").getByText("Página 10 de 605")).toBeVisible();
    await expect(atualmente(page).getByRole("button", { name: /^Desfazer/ })).toHaveCount(0);
  });
});

test("atualmente: o episódio que descobre abre a cena por cima do Perfil, e o XP do cartão já conta", async ({ page }) => {
  test.slow();
  const ilha = serieDestaRodada();
  ligarConquistaDaTemporada(ilha.id, 1);
  await contaComOsItens(page, [ilha]);
  await comecar(page, ilha, "Assistindo");
  await page.goto("/perfil");
  await esperarGravar(page, () => obra(page, "Ilha de Vidro").getByRole("button", { name: "Marcar T1 E1 de Ilha de Vidro como visto" }).click());
  await expect(obra(page, "Ilha de Vidro").getByRole("status")).toHaveText("Salvo");
  await expect(page.locator("main")).not.toContainText(/conquista/i);

  await esperarGravar(page, () => obra(page, "Ilha de Vidro").getByRole("button", { name: "Marcar T1 E2 de Ilha de Vidro como visto" }).click());
  const telinha = page.getByRole("dialog", { name: "Conquista desbloqueada O Último Farol" });
  await expect(telinha).toBeVisible();
  await telinha.getByRole("button", { name: "Fechar" }).click();
  const cena = page.getByRole("dialog", { name: "Ilha de Vidro: Temporada terminada" });
  await semViolacoes(page);
  await cena.getByRole("button", { name: "Voltar ao Perfil" }).click();

  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("region", { name: "Cartão de identidade" })).toContainText("5.000 XP no total");
  await expect(obra(page, "Ilha de Vidro").getByText("Próximo · T2 E1")).toBeVisible();
});
