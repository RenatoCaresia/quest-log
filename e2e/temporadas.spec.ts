import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComOsItens, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";
import { ligarConquistaDaTemporada } from "./apoio/banco";
import { escutarOApp } from "./apoio/som";

// Terminar uma temporada na ficha (QL-06): docs/features/ql-06-conquistas.feature, regra "Uma
// temporada conta sem a série inteira". A série e a conquista são inventadas, e é o motor de verdade
// que a descobre. A série tem 3 temporadas, de 2, 2 e 1 episódios (e2e/apoio/fontes-falsas.mjs).

/** Uma série só desta rodada (ver ligarConquistaDaTemporada). */
const serieDestaRodada = (): ItemDaBuscaFalsa => ({
  midia: "serie",
  id: `tmdb-serie-99${Date.now()}${test.info().parallelIndex}`,
  titulo: "Ilha de Vidro",
  tituloOriginal: null,
  ano: 2001,
  autoria: null,
  capa: null,
  nota: null,
});

const ultimoVisto = (page: Page) => page.getByRole("region", { name: "Último visto" });
const marcar = (page: Page, episodio: string) => ultimoVisto(page).getByRole("button", { name: `Marcar ${episodio} como visto` });
const telinha = (page: Page) => page.getByRole("dialog", { name: "Conquista desbloqueada O Último Farol" });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("temporada: o último episódio dela descobre, com o som, e a série continua em andamento", async ({ page }) => {
  test.slow();
  const ilha = serieDestaRodada();
  ligarConquistaDaTemporada(ilha.id, 2);
  const som = await escutarOApp(page);
  await contaComOsItens(page, [ilha]);
  await page.goto(`/backlog/${ilha.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));

  await test.step("os outros episódios, e a temporada 1 inteira, não dão nenhuma pista", async () => {
    for (const episodio of ["T1 E1", "T1 E2", "T2 E1"]) {
      await esperarGravar(page, () => marcar(page, episodio).click());
      await expect(page.getByText(`${episodio} marcado como visto.`)).toBeVisible();
    }
    await expect(page.locator(".comemoracao")).toHaveCount(0);
    expect(await page.content()).not.toMatch(/Último Farol|conquista/i);
  });

  await test.step("o último episódio da temporada 2 abre a telinha, com o som", async () => {
    await som.zerar();
    await esperarGravar(page, () => marcar(page, "T2 E2").click());
    await expect(telinha(page)).toHaveAccessibleDescription("Você chegou ao nível 3, Conquista desbloqueada: O Último Farol, Lendária, +5.000 XP, Novo no seu perfil: avatar Fita");
    await esperarOEfeitoDaFita(page);
    expect((await som.ouvido()).pico).toBeGreaterThan(0.01);
    await semViolacoes(page);
  });

  await test.step("Como desbloqueei? diz qual temporada", async () => {
    await telinha(page).getByRole("button", { name: "Como desbloqueei?" }).click();
    await expect(telinha(page)).toContainText("Ilha de Vidro · Temporada 2");
    await semViolacoes(page);
    await telinha(page).getByRole("button", { name: "Fechar" }).click();
  });

  await test.step("a ficha continua em andamento, com o Desfazer do episódio ali", async () => {
    await expect(page.locator(".comemoracao").getByRole("heading", { name: "Temporada terminada" })).toBeVisible();
    await expect(ultimoVisto(page).getByText("Próximo: T3 E1")).toBeVisible();
    await semViolacoes(page);
    await esperarGravar(page, () => ultimoVisto(page).getByRole("button", { name: "Desfazer" }).click());
    await expect(ultimoVisto(page).getByText("T2 E1", { exact: true })).toBeVisible();
  });

  await test.step("marcar de novo não descobre outra vez", async () => {
    await page.reload();
    await esperarGravar(page, () => marcar(page, "T2 E2").click());
    await expect(page.getByText("T2 E2 marcado como visto.")).toBeVisible();
    await expect(page.locator(".comemoracao")).toHaveCount(0);
  });

  await test.step("no Perfil, só o XP da conquista, e o detalhe com a temporada", async () => {
    await page.goto("/perfil");
    await expect(page.getByText("5.000 XP", { exact: true }).last()).toBeVisible();
    await page.getByRole("region", { name: "Conquistas" }).getByRole("list", { name: "Mais recentes" }).getByRole("button").click();
    await expect(page.getByRole("dialog")).toContainText("Ilha de Vidro · Temporada 2");
  });
});

test("temporada: o último episódio da série conclui e descobre numa cena só", async ({ page }) => {
  test.slow();
  const ilha = serieDestaRodada();
  ligarConquistaDaTemporada(ilha.id, 3);
  await contaComOsItens(page, [ilha]);
  await page.goto(`/backlog/${ilha.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
  for (const episodio of ["T1 E1", "T1 E2", "T2 E1", "T2 E2"]) {
    await esperarGravar(page, () => marcar(page, episodio).click());
    await expect(page.getByText(`${episodio} marcado como visto.`)).toBeVisible();
  }

  await marcar(page, "T3 E1").click();
  await page.getByRole("region", { name: "T3 E1 é o último episódio. Terminou?" }).getByRole("button", { name: "Confirmar +1.500 XP" }).click();

  await expect(telinha(page)).toHaveAccessibleDescription("+1.500 XP, Você chegou ao nível 4, Conquista desbloqueada: O Último Farol, Lendária, +5.000 XP, Novo no seu perfil: avatar Fita");
  await esperarOEfeitoDaFita(page);
  await expect(telinha(page)).toContainText("1.500 da série e 5.000 da conquista. +6.500 XP no total");
  await semViolacoes(page);
  await telinha(page).getByRole("button", { name: "Continuar" }).click();
  await expect(page.locator(".comemoracao")).toHaveCount(1);
  await expect(page.locator(".comemoracao").getByRole("heading", { name: "Série concluída" })).toBeVisible();
});
