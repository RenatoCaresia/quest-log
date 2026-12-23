import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { escolherFavoritos, fazerAmizade, porNoBacklog } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// Os seis favoritos no cartão que os amigos veem (QL-13): docs/features/ql-13-perfil.feature, 23/12/2026.

const SEIS = ["Matrix", "Duna", "Ruptura", "Hades", "O Hobbit", "Um título bem comprido, para ver como ele quebra no cartão"];

async function abrirOCartao(page: Page, nome: string) {
  await page.goto("/inicio/amigos");
  await page.getByRole("button", { name: "Adicionar amigos" }).first().click();
  const pessoas = page.getByRole("dialog", { name: "Adicionar amigos" });
  await pessoas.getByRole("button", { name: /^Amigos/ }).click();
  await pessoas.getByRole("button", { name: "Ver " + nome }).click();
  await page.getByRole("dialog", { name: "Amizade" }).getByRole("button", { name: "Ver perfil" }).click();
  const cartao = page.getByRole("dialog", { name: "Perfil", exact: true });
  await expect(cartao).toBeVisible();
  return cartao;
}

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}

test("favoritos: o amigo vê os seis na ordem, e a pessoa esconde pelo caminho do Perfil", { tag: "@celular" }, async ({ page, browser }) => {
  test.slow();
  const outra = await browser.newContext();
  try {
    // Arrange: Bruno escolheu seis obras de antes da amizade; Ana tem uma delas.
    const doBruno = await outra.newPage();
    const [ana, bruno] = [await criarContaConfirmada(page), await criarContaConfirmada(doBruno)];
    porNoBacklog(bruno, [
      { titulo: SEIS[0], midia: "filme", status: "concluido", nota: 10 },
      { titulo: SEIS[1], midia: "livro", status: "concluido", id: "ol-OL893415W" },
      { titulo: SEIS[2], midia: "serie", status: "em_andamento", coracao: true },
      { titulo: SEIS[3], midia: "jogo", status: "concluido" },
      { titulo: SEIS[4], midia: "livro", status: "concluido" },
      { titulo: SEIS[5], midia: "filme", status: "concluido" },
      { titulo: "Só com o coração", midia: "filme", status: "concluido", coracao: true },
    ]);
    porNoBacklog(ana, [{ titulo: "Duna", midia: "livro", status: "quero", id: "ol-OL893415W" }]);
    escolherFavoritos(bruno, SEIS);
    fazerAmizade({ email: ana, nome: "Ana" }, { email: bruno, nome: "Bruno" });

    await test.step("no cartão do Bruno, os seis, na ordem dele", async () => {
      const cartao = await abrirOCartao(page, "Bruno");
      const itens = cartao.getByRole("list", { name: "Favoritos" }).getByRole("listitem");
      await expect(itens).toHaveText(["Filme: " + SEIS[0], "Livro: Duna", "Série: Ruptura", "Jogo: Hades", "Livro: O Hobbit", "Filme: " + SEIS[5]]);
      await expect(cartao.getByText("No seu backlog também · Duna", { exact: true })).toBeVisible();
      await semViolacoes(page);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    });

    await test.step("no Perfil do Bruno, o aviso leva à Privacidade, e desmarcar tira o aviso", async () => {
      await doBruno.goto("/perfil");
      const favoritos = doBruno.getByRole("region", { name: "Meus favoritos" });
      await expect(favoritos.getByText("Seus amigos veem esta prateleira.")).toBeVisible();
      await semViolacoes(doBruno);
      await favoritos.getByRole("link", { name: "Privacidade" }).click();
      const janela = doBruno.getByRole("dialog", { name: "Privacidade" });
      const opcao = janela.getByRole("checkbox", { name: "Favoritos do Perfil" });
      await expect(opcao).toBeChecked();
      await semViolacoes(doBruno);
      await opcao.click();
      await expect(opcao).not.toBeChecked();
      await expect(opcao).toBeEnabled();
      await janela.getByRole("button", { name: "Fechar", exact: true }).click();
      await expect(doBruno).toHaveURL(/\/inicio\/amigos$/);
      await doBruno.goBack();
      await expect(favoritos.getByRole("link", { name: /^Matrix/ })).toBeVisible();
      await expect(favoritos.getByText("Seus amigos veem esta prateleira.")).toHaveCount(0);
    });

    await test.step("a Ana deixa de ver, e o resto do cartão continua", async () => {
      const cartao = await abrirOCartao(page, "Bruno");
      await expect(cartao.getByRole("region", { name: "Prévia do cartão" })).toBeVisible();
      await expect(cartao.getByRole("list", { name: "Favoritos" })).toHaveCount(0);
      await expect(cartao.getByText("Matrix")).toHaveCount(0);
    });
  } finally {
    await outra.close();
  }
});
