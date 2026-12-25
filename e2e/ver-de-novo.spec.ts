import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComOsItens, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";
import { concluiuOntem, ligarConquistaDeHoje } from "./apoio/banco";

// "Assisti de novo" na ficha (QL-06): docs/features/ql-06-conquistas.feature, regra ""Assisti de
// novo" registra uma nova sessão". A conquista é inventada, e é o motor de verdade que a descobre.

/** Um filme inventado só desta rodada (ver ligarConquistaDeHoje). */
const filmeDestaRodada = (): ItemDaBuscaFalsa => ({
  midia: "filme",
  id: `tmdb-filme-99${Date.now()}${test.info().parallelIndex}`,
  titulo: "Farol de Névoa",
  tituloOriginal: null,
  ano: 2001,
  autoria: null,
  capa: null,
  nota: null,
});

const botao = (page: Page) => page.getByRole("button", { name: "Assisti de novo" });
const desfazer = (page: Page) => page.getByRole("button", { name: "Desfazer" });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("rever: uma sessão por dia, com Desfazer, e a descoberta no dia certo, só com o XP dela", async ({ page }) => {
  test.slow();
  const nevoa = filmeDestaRodada();
  const email = await contaComOsItens(page, [nevoa]);
  await page.goto(`/backlog/${nevoa.id}`);

  await test.step("no dia da conclusão, a sessão de hoje já está registrada", async () => {
    await expect(botao(page)).toHaveCount(0);
    await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
    await esperarOEfeitoDaFita(page);
    await esperarGravar(page, () => botao(page).click());
    await expect(page.getByText("A sessão de hoje já está registrada.")).toBeVisible();
    await expect(desfazer(page)).toHaveCount(0);
  });

  await test.step("no dia seguinte, ela entra, sem XP, e dá para desfazer", async () => {
    concluiuOntem(email);
    await page.reload();
    // O aviso aparece embaixo dos dois botões, sem tirar o "Compartilhar" do lado.
    const distancia = async () => {
      const [rever, compartilhar] = [(await botao(page).boundingBox())!, (await page.getByRole("button", { name: "Compartilhar", exact: true }).boundingBox())!];
      return { x: Math.round(compartilhar.x - rever.x), y: Math.round(compartilhar.y - rever.y) };
    };
    // Com o mouse em cima, um botão sobe 3 px: ele sai antes de cada medida, e a chegada da ficha termina.
    await page.mouse.move(0, 0);
    await esperarOEfeitoDaFita(page);
    await expect.poll(async () => (await distancia()).y).toBe(0);
    const antes = await distancia();
    await esperarGravar(page, () => botao(page).click());
    await expect(page.getByText("A sessão de hoje foi registrada.")).toBeVisible();
    await page.mouse.move(0, 0);
    await expect.poll(distancia).toEqual(antes);
    await expect(page.locator(".comemoracao")).toHaveCount(0);
    expect(await page.content()).not.toMatch(/conquista/i);
    await semViolacoes(page);
    await esperarGravar(page, () => desfazer(page).click());
    await expect(page.getByText("Sessão desfeita.")).toBeVisible();
    await expect(botao(page)).toBeFocused();
  });

  await test.step("no dia certo, rever descobre, e o filme não dá de novo os 500 XP", async () => {
    ligarConquistaDeHoje(email, nevoa.id);
    await esperarGravar(page, () => botao(page).click());
    const telinha = page.getByRole("dialog", { name: "Conquista desbloqueada Luz Acesa" });
    await expect(telinha).toHaveAccessibleDescription("Você chegou ao nível 2, Conquista desbloqueada: Luz Acesa, Incomum, +500 XP");
    await esperarOEfeitoDaFita(page);
    await expect(telinha.locator(".comemoracao-nivel")).toContainText("0 de 2.000 XP");
    await semViolacoes(page);
    await telinha.getByRole("button", { name: "Continuar" }).click();
    await expect(page.locator(".comemoracao").getByRole("heading", { name: "Filme assistido de novo" })).toBeVisible();
    await semViolacoes(page);
  });

  await test.step("e o Perfil soma 1.000 XP: 500 do filme e 500 da conquista", async () => {
    await page.goto("/perfil");
    await expect(page.getByRole("region", { name: "Conquistas" }).getByRole("list", { name: "Mais recentes" }).getByRole("button")).toHaveAccessibleName(/^Luz Acesa Incomum/);
    await expect(page.getByText("1.000 XP", { exact: true }).last()).toBeVisible();
  });
});
