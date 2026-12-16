import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  concluirPelaFicha,
  contaComOsItens,
  esperarGravar,
  esperarOEfeitoDaFita,
  esperarOTitulo,
  mudarStatusPara,
  type ItemDaBuscaFalsa,
} from "./apoio/backlog";
import { tornarRetroativas } from "./apoio/banco";

// As conquistas (QL-06): docs/features/ql-06-conquistas.feature. A busca é simulada; o status, o
// XP e as conquistas gravam no Supabase local, e quem desbloqueia é o banco, num gatilho.

const MATRIX: ItemDaBuscaFalsa = { id: "tmdb-filme-603", midia: "filme", titulo: "Matrix", tituloOriginal: null, ano: 1999, autoria: null, capa: null, nota: null };
const HADES: ItemDaBuscaFalsa = { id: "igdb-113112", midia: "jogo", titulo: "Hades", tituloOriginal: null, ano: 2020, autoria: "Supergiant Games", capa: null, nota: null };

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** O cartão de uma conquista no Perfil, pelo nome que o leitor de tela ouve. */
const cartao = (page: Page, nome: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: nome, level: 3, exact: true }) });

test("concluir o primeiro item desbloqueia o Primeiro Passo, no aviso e no Perfil", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [MATRIX]);

  await test.step("abrir o app guarda o fuso do navegador na conta", async () => {
    const fuso = page.waitForResponse((resposta) => new URL(resposta.url()).pathname === "/api/fuso");
    await page.goto(`/backlog/${MATRIX.id}`);
    expect((await fuso).status()).toBe(200);
    await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
  });

  await test.step("o aviso mostra o XP do filme e o Primeiro Passo, com o Ver no Perfil", async () => {
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    const resultado = page.getByRole("heading", { name: "Filme concluído" });
    await expect(resultado).toHaveAccessibleDescription("+500 XP, Você chegou ao nível 2, Conquista desbloqueada: Primeiro Passo, +500 XP");
    const comemoracao = page.locator(".comemoracao");
    await expect(comemoracao.locator(".comemoracao-xp")).toHaveText("+500 XP");
    await expect(comemoracao.locator(".comemoracao-premio")).toHaveText("Conquista desbloqueadaPrimeiro Passo+500 XP");
    await semViolacoes(page);
  });

  await test.step("o Perfil mostra o Primeiro Passo com a data e as outras nove trancadas, com o placar", async () => {
    await page.getByRole("link", { name: "Ver no Perfil" }).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByRole("region", { name: "Conquistas" })).toContainText("1 de 10 desbloqueadas");
    await expect(page.getByRole("region", { name: "Conquistas" }).getByRole("heading", { level: 3 })).toHaveCount(10);
    await expect(cartao(page, "Primeiro Passo")).toContainText(/Desbloqueada em \d{1,2}º? de [a-zç]+$/);
    await expect(cartao(page, "Cinéfilo I")).toContainText("Concluir 10 filmes");
    await expect(cartao(page, "Cinéfilo I").getByText("1 / 10")).toBeVisible();
    await expect(cartao(page, "Cinéfilo I")).toContainText("Trancada, 1 de 10");
    await expect(cartao(page, "Maratonista").getByText("1 / 3")).toBeVisible();
    await expect(cartao(page, "Multiverso").getByText("1 / 4")).toBeVisible();
    await expect(cartao(page, "Missão Cumprida")).toContainText("Completar a primeira side quest");
    await semViolacoes(page);
  });
});

test("abandonar pela primeira vez desbloqueia o Desapego, sem XP da ação", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [HADES]);
  await page.goto(`/backlog/${HADES.id}`);

  await esperarGravar(page, () => mudarStatusPara(page, "Abandonado"));
  const comemoracao = page.locator(".comemoracao");
  await expect(comemoracao.getByRole("heading", { name: "Jogo abandonado" })).toHaveAccessibleDescription("Conquista desbloqueada: Desapego, +500 XP");
  await expect(comemoracao.locator(".comemoracao-premio")).toHaveText("Conquista desbloqueadaDesapego+500 XP");
  await expect(comemoracao.locator(".comemoracao-xp")).toHaveCount(0);
  await expect(comemoracao.getByRole("link", { name: "Ver no Perfil" })).toBeVisible();
  await expect(comemoracao).not.toHaveAttribute("data-animando", "true");
  await semViolacoes(page);
});

test("quem já tinha conquistas vê o aviso no Início, uma vez só", async ({ page }) => {
  test.slow();
  const email = await contaComOsItens(page, [MATRIX, HADES]);
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
  await page.goto(`/backlog/${HADES.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Abandonado"));
  // O Primeiro Passo e o Desapego viram retroativas, como as que o acerto deu a quem já usava o app.
  tornarRetroativas(email);
  const aviso = page.locator(".aviso-de-xp").filter({ hasText: "Você já tinha" });

  await test.step("o Início mostra as duas, com o XP, as placas e o Ver no Perfil", async () => {
    // Ao aparecer, o aviso conta como visto: espera o app avisar o servidor.
    await esperarGravar(page, async () => {
      await page.goto("/inicio");
    });
    await expect(aviso.getByText("Você já tinha 2 conquistas", { exact: true })).toBeVisible();
    await expect(aviso.locator("p")).toHaveText("Você já tinha 2 conquistas, +1.000 XP: Primeiro Passo e Desapego");
    await expect(aviso.locator(".placa")).toHaveCount(2);
    await expect(aviso.getByRole("link", { name: "Ver no Perfil" })).toBeVisible();
    await semViolacoes(page);
  });

  await test.step("na visita seguinte, o aviso some, e as duas continuam no Perfil", async () => {
    await page.reload();
    // 500 XP de Matrix e 1.000 das duas conquistas: o nível já chegou, e o aviso não.
    await expect(page.getByRole("region", { name: "Seu nível" })).toContainText("Faltam 1.500 XP para o nível 3");
    await expect(page.getByText("Você já tinha")).toHaveCount(0);
    await page.goto("/perfil");
    await expect(page.getByRole("region", { name: "Conquistas" })).toContainText("2 de 10 desbloqueadas");
  });
});
