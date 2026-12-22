import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComDuna, esperarATelaParar, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, medir, mudarStatusPara } from "./apoio/backlog";

// A data do status é da pessoa (QL-04): docs/features/ql-04-backlog.feature. As datas do teste são
// de 2024, para não depender do dia em que ele roda.

const linha = (page: Page, texto: RegExp | string) => page.getByRole("article").getByText(texto);

async function violacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarATelaParar(page);
  await esperarOTitulo(page);
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  return axe.violations.map((violacao) => [violacao.id, violacao.nodes.map((no) => no.target.join(" "))]);
}

test("data do status: a pessoa diz quando terminou, e a ficha, o card e o filtro seguem essa data", { tag: "@celular" }, async ({ page }) => {
  // Mede cada botão do calendário e passa o axe: sozinho, leva até 24 s, perto do limite de 30.
  test.slow();
  await contaComDuna(page);
  await page.goto("/backlog/ol-OL893415W");
  const mudarData = page.getByRole("button", { name: "Mudar data" });

  await test.step("Na lista não tem: é o dia em que o título entrou no backlog", async () => {
    await expect(linha(page, /^Na lista · desde \d/)).toBeVisible();
    await expect(mudarData).toHaveCount(0);
  });

  await test.step("concluir continua com um toque só, com a data de hoje", async () => {
    await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
    await expect(linha(page, /^Concluído · em \d/)).toBeVisible();
  });

  const xp = page.locator(".comemoracao");
  await expect(xp).toBeVisible();

  await test.step("o calendário, sem violações e dentro da tela", async () => {
    await mudarData.click();
    const janela = page.getByRole("dialog", { name: "Concluído em que dia?" });
    await expect(janela).toBeVisible();
    expect(await violacoes(page)).toEqual([]);
    const sobra = await janela.evaluate((caixa) => caixa.scrollWidth - caixa.clientWidth);
    expect(sobra).toBeLessThanOrEqual(0);
    for (const botao of await janela.getByRole("button").all()) expect((await medir(botao)).height).toBeGreaterThanOrEqual(44);
  });

  await test.step("o ano pelo campo, o mês pelas setas, e o dia grava", async () => {
    const janela = page.getByRole("dialog");
    await janela.getByRole("textbox", { name: "Ano" }).fill("2024");
    const marco = janela.getByRole("button", { name: "3 de março de 2024", exact: true });
    // O teste começa no mês de agora: as setas vão até março, para trás ou para a frente.
    const mes = new Date().getMonth();
    const seta = janela.getByRole("button", { name: mes >= 2 ? "Mês anterior" : "Próximo mês" });
    for (let passo = 0; passo < Math.abs(mes - 2); passo++) await seta.click();
    await esperarGravar(page, () => marco.click());
    await expect(janela).toHaveCount(0);
    await expect(linha(page, "Concluído · em 3 de março de 2024")).toBeVisible();
    await expect(mudarData).toBeFocused();
  });

  await test.step("recarregar mostra a mesma data, e o card também", async () => {
    await page.reload();
    await expect(linha(page, "Concluído · em 3 de março de 2024")).toBeVisible();
    await page.goto("/backlog?status=concluido&ano=2024");
    await page.getByRole("button", { name: "Ampliar Livros" }).click();
    await expect(page.getByRole("link", { name: /^Duna, livro, Frank Herbert · 1965, Concluído · em 3 de março de 2024/ })).toBeVisible();
  });

  // A trajetória segue o dia que a pessoa disse (decidido em 22/12/2026, docs/features/ql-13-perfil.feature).
  await test.step("no Perfil, a fita fica no mês que a pessoa disse", async () => {
    await page.goto("/perfil");
    const trajetoria = page.getByRole("region", { name: "Minha trajetória" });
    await expect(trajetoria.getByRole("button", { name: "Março de 2024: 1 livro", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(trajetoria.getByRole("group", { name: /^Conclusões de/ })).toHaveCount(1);
  });

  await test.step("mudar de status começa uma data nova", async () => {
    await page.goto("/backlog/ol-OL893415W");
    await mudarStatusPara(page, "Desmarcar conclusão");
    await esperarGravar(page, () => page.getByRole("dialog").getByRole("button", { name: "Desmarcar", exact: true }).click());
    await expect(linha(page, /^Lendo · desde \d+º? de [a-zç]+$/)).toBeVisible();
  });
});

test("data do status: sem rede, a linha volta para a data de antes, com o aviso", async ({ page }) => {
  await contaComDuna(page);
  await page.goto("/backlog/ol-OL893415W");
  await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));
  await expect(linha(page, /^Lendo · desde \d/)).toBeVisible();
  const antes = await linha(page, /^Lendo · desde \d/).textContent();

  await page.getByRole("button", { name: "Mudar data" }).click();
  await page.getByRole("dialog").getByRole("textbox", { name: "Ano" }).fill("2024");
  await page.route("**/backlog/ol-OL893415W", (rota) => (rota.request().method() === "POST" ? rota.abort() : rota.continue()));
  await page.getByRole("dialog").getByRole("button", { name: /^1º de / }).click();

  await expect(page.getByRole("article").getByRole("alert")).toHaveText("Não deu para mudar a data agora. Tente de novo.");
  await expect(linha(page, antes!)).toBeVisible();
});
