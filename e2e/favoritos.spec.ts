import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarGravar, esperarOEfeitoDaFita } from "./apoio/backlog";
import { porNoBacklog } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// Os seis favoritos do Perfil (QL-13): docs/features/ql-13-perfil.feature, fatia 2. Grava no Supabase local,
// de verdade.

const prateleira = (page: Page) => page.getByRole("region", { name: "Meus favoritos" });
const janela = (page: Page) => page.getByRole("dialog", { name: "Escolher um favorito" });
/** Os favoritos, na ordem, pelo nome de cada capa. */
const naPrateleira = (page: Page) => prateleira(page).getByRole("link");

/** As obras de um grupo da janela, na ordem, pelo nome que o leitor de tela lê. */
async function opcoes(page: Page, grupo: string, nomes: string[]) {
  const botoes = janela(page).getByRole("region", { name: grupo }).getByRole("button");
  await expect(botoes).toHaveCount(nomes.length);
  for (const [posicao, nome] of nomes.entries()) await expect(botoes.nth(posicao)).toHaveAccessibleName(nome);
}

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}

async function escolher(page: Page, convite: string, procurar: string, obra: string) {
  await prateleira(page).getByRole("button", { name: convite }).click();
  await janela(page).getByRole("searchbox", { name: "Procurar entre as suas obras" }).fill(procurar);
  await esperarGravar(page, () => janela(page).getByRole("button", { name: obra }).click());
  await expect(janela(page)).toHaveCount(0);
}

test("favoritos: escolher, arrumar, tirar e abrir a ficha, no computador e no celular", { tag: "@celular" }, async ({ page }) => {
  // Cria a conta, grava várias vezes e recarrega: num computador lento, passa dos 30 s.
  test.slow();
  const email = await criarContaConfirmada(page);
  porNoBacklog(email, [
    { titulo: "Duna", midia: "livro", status: "concluido" },
    { titulo: "Matrix", midia: "filme", status: "concluido", coracao: true },
    { titulo: "Ruptura", midia: "serie", status: "em_andamento", coracao: true },
    { titulo: "O Hobbit", midia: "livro", status: "quero" },
    { titulo: "Órbita Zero", midia: "jogo", status: "concluido" },
  ]);
  await page.goto("/perfil");

  await test.step("sem favoritos, o convite", async () => {
    await expect(prateleira(page).getByRole("button", { name: "Escolher o primeiro" })).toBeVisible();
    await expect(prateleira(page)).toContainText("Seis lugares para o que mais marcou você: filme, série, livro ou jogo.");
    await semViolacoes(page);
  });

  await test.step("a janela mostra primeiro as obras com o coração, sem a que está em Quero", async () => {
    await prateleira(page).getByRole("button", { name: "Escolher o primeiro" }).click();
    await opcoes(page, "Com o coração", ["Matrix, Filme", "Ruptura, Série"]);
    await opcoes(page, "Outras que você concluiu", ["Duna, Livro", "Órbita Zero, Jogo"]);
    await expect(janela(page)).not.toContainText("O Hobbit");
    await janela(page).getByRole("searchbox", { name: "Procurar entre as suas obras" }).fill("xyz");
    await expect(janela(page)).toContainText("Nenhuma obra sua com “xyz”.");
    await semViolacoes(page);
    await janela(page).getByRole("button", { name: "Cancelar" }).click();
    await expect(prateleira(page).getByRole("button", { name: "Escolher o primeiro" })).toBeFocused();
  });

  await test.step("escolher três, que ficam na ordem depois de recarregar", async () => {
    await escolher(page, "Escolher o primeiro", "orbita", "Órbita Zero, Jogo");
    await escolher(page, "Escolher mais um", "matrix", "Matrix, Filme");
    await escolher(page, "Escolher mais um", "ruptura", "Ruptura, Série");
    await expect(naPrateleira(page)).toHaveText(["Órbita Zero, Jogo", "Matrix, Filme", "Ruptura, Série"]);
    await page.reload();
    await expect(naPrateleira(page)).toHaveText(["Órbita Zero, Jogo", "Matrix, Filme", "Ruptura, Série"]);
  });

  await test.step("arrumar com as setas", async () => {
    await prateleira(page).getByRole("button", { name: "Arrumar" }).click();
    await esperarGravar(page, () => prateleira(page).getByRole("button", { name: "Levar Ruptura para a esquerda" }).click());
    await expect(page.getByRole("status").filter({ hasText: "Ruptura: lugar 2 de 3." })).toBeAttached();
    await semViolacoes(page);
  });

  await test.step("arrastar Matrix para o primeiro lugar", async () => {
    const lugares = prateleira(page).locator("li[data-favorito]");
    const de = await lugares.nth(2).locator(":scope > span").first().boundingBox();
    const para = await lugares.nth(0).locator(":scope > span").first().boundingBox();
    await esperarGravar(page, async () => {
      await page.mouse.move(de!.x + de!.width / 2, de!.y + de!.height / 2);
      await page.mouse.down();
      await page.mouse.move(para!.x + para!.width / 2, para!.y + para!.height / 2, { steps: 12 });
      await page.mouse.up();
    });
    await expect(page.getByRole("status").filter({ hasText: "Matrix: lugar 1 de 3." })).toBeAttached();
  });

  await test.step("tirar Órbita Zero, e os outros ficam sem buraco", async () => {
    await esperarGravar(page, () => prateleira(page).getByRole("button", { name: "Tirar Órbita Zero dos favoritos" }).click());
    await prateleira(page).getByRole("button", { name: "Pronto" }).click();
    await expect(naPrateleira(page)).toHaveText(["Matrix, Filme", "Ruptura, Série"]);
    await page.reload();
    await expect(naPrateleira(page)).toHaveText(["Matrix, Filme", "Ruptura, Série"]);
  });

  await test.step("a capa abre a ficha, e a volta é para o Perfil", async () => {
    await naPrateleira(page).first().click();
    await expect(page).toHaveURL(/\/backlog\/[^/?]+\?de=perfil$/);
    await expect(page.getByRole("heading", { level: 1, name: "Matrix" })).toBeVisible();
    await page.getByRole("main").getByRole("link", { name: "Perfil", exact: true }).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(naPrateleira(page)).toHaveText(["Matrix, Filme", "Ruptura, Série"]);
  });
});
