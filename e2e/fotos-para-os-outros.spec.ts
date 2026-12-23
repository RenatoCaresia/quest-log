import { readFile } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { esperarGravar, esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { fazerAmizade, semEscolherQuemVeAsFotos } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// Quem vê as fotos do cartão (QL-13): docs/features/ql-13-perfil.feature, "As fotos que os outros veem". As fotos
// passam de verdade pelo Storage local e pela rota /api/fotos. Todas as combinações de quem vê estão no teste do
// banco, em supabase/tests/database/fotos-para-os-outros.test.sql.

async function importar(page: Page, parte: "Avatar" | "Fundo", arquivo: string) {
  const janela = page.getByRole("dialog", { name: "Editar perfil" });
  await janela.getByRole("tab", { name: parte }).click();
  await janela.getByLabel(/^Importar (imagem|outra)$/).setInputFiles({ name: "foto", mimeType: arquivo.endsWith("png") ? "image/png" : "image/webp", buffer: await readFile(join(process.cwd(), "public", arquivo)) });
  await expect(janela.getByRole("radio", { name: "Sua imagem" })).toBeChecked();
}

/** A foto abriu mesmo, e não só o endereço dela. */
async function esperarAFoto(imagem: Locator) {
  await expect.poll(() => imagem.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
}

async function abrirPessoas(page: Page) {
  await page.goto("/inicio/amigos");
  await page.getByRole("button", { name: "Adicionar amigos" }).first().click();
  return page.getByRole("dialog", { name: "Adicionar amigos" });
}

async function abrirOCartao(page: Page, nome: string) {
  const pessoas = await abrirPessoas(page);
  await pessoas.getByRole("button", { name: /^Amigos/ }).click();
  await pessoas.getByRole("button", { name: "Ver " + nome }).click();
  await page.getByRole("dialog", { name: "Amizade" }).getByRole("button", { name: "Ver perfil" }).click();
  return page.getByRole("dialog", { name: "Perfil", exact: true });
}

async function escolherNaPrivacidade(page: Page, opcao: string) {
  await page.goto("/inicio/amigos?janela=privacidade");
  const quem = page.getByRole("dialog", { name: "Privacidade" }).getByRole("combobox", { name: "Quem vê minhas fotos?" });
  await esperarGravar(page, async () => void (await quem.selectOption(opcao)));
  await expect(quem).toBeEnabled();
  await expect(quem.locator("option:checked")).toHaveText(opcao);
}

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
}

test("fotos: a pessoa escolhe quem vê, e quem perde o direito deixa de abrir", { tag: "@celular" }, async ({ page, browser }) => {
  // Duas contas, duas fotos enviadas e várias telas: num computador lento, passa dos 90 s.
  test.setTimeout(180_000);
  const outra = await browser.newContext();
  const semConta = await browser.newContext();
  try {
    // Arrange: Bruno importou as duas fotos quando só ele as via, e é amigo da Ana.
    const bruno = "Bruno " + Math.random().toString(36).slice(2, 8);
    const doBruno = await outra.newPage();
    const [daAna, daConta] = [await criarContaConfirmada(page), await criarContaConfirmada(doBruno)];
    await doBruno.goto("/perfil");
    await doBruno.getByRole("button", { name: "Editar perfil" }).click();
    await importar(doBruno, "Avatar", "astralyze.png");
    await expect(doBruno.getByRole("dialog").getByText("Seus amigos podem ver esta foto.")).toBeVisible();
    await importar(doBruno, "Fundo", "cartao/telhados.webp");
    await doBruno.getByRole("dialog").getByRole("button", { name: "Salvar" }).click();
    await expect(doBruno.getByRole("dialog")).toHaveCount(0, { timeout: 15_000 });
    fazerAmizade({ email: daAna, nome: "Ana" }, { email: daConta, nome: bruno });
    semEscolherQuemVeAsFotos(daConta);

    await test.step("sem a escolha do Bruno, a Ana vê a inicial e a fita virgem", async () => {
      const cartao = await abrirOCartao(page, bruno);
      await expect(cartao.locator("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
      await expect(cartao.locator("[data-fundo]")).toHaveAttribute("data-fundo", "fita");
      await expect(cartao.getByRole("button", { name: "Denunciar foto" })).toHaveCount(0);
    });

    await test.step("o Perfil do Bruno pergunta, e a resposta não volta a ser pedida", async () => {
      await doBruno.reload();
      const pergunta = doBruno.getByRole("region", { name: "Quem pode ver suas fotos?" });
      await expect(pergunta).toBeVisible();
      await semViolacoes(doBruno);
      await esperarGravar(doBruno, () => pergunta.getByRole("button", { name: "Só amigos" }).click());
      await expect(doBruno.getByText("Escolha salva.")).toBeVisible();
      await doBruno.reload();
      await expect(doBruno.getByRole("button", { name: "Editar perfil" })).toBeVisible();
      await expect(pergunta).toHaveCount(0);
    });

    let endereco = "";
    await test.step("a Ana vê as duas fotos, e quem não entrou não abre o endereço", async () => {
      const cartao = await abrirOCartao(page, bruno);
      const [avatar, fundo] = [cartao.locator("[data-avatar] img"), cartao.locator("[data-fundo='imagem'] img")];
      await esperarAFoto(avatar);
      await esperarAFoto(fundo);
      endereco = (await avatar.getAttribute("src"))!;
      expect(endereco).toMatch(/^\/api\/fotos\/[0-9a-f-]{36}\/avatar\?v=[0-9a-f-]{36}$/);
      await semViolacoes(page);
      expect((await semConta.request.get(endereco)).status()).toBe(401);
    });

    await test.step("com Só eu, a mesma foto deixa de abrir para a Ana", async () => {
      expect((await page.request.get(endereco)).status()).toBe(200);
      await escolherNaPrivacidade(doBruno, "Só eu");
      expect((await page.request.get(endereco)).status()).toBe(404);
      const cartao = await abrirOCartao(page, bruno);
      await expect(cartao.locator("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
    });

    await test.step("com Todo mundo, quem não é amigo vê a foto na busca e pode denunciar", async () => {
      await escolherNaPrivacidade(doBruno, "Todo mundo");
      await semViolacoes(doBruno);
      const cartao = await abrirOCartao(page, bruno);
      await cartao.getByRole("button", { name: "Desfazer amizade" }).click();
      await page.getByRole("dialog", { name: "Desfazer amizade?" }).getByRole("button", { name: "Desfazer amizade" }).click();
      await expect(page.getByRole("dialog", { name: "Desfazer amizade?" })).toHaveCount(0);

      const pessoas = await abrirPessoas(page);
      await pessoas.getByRole("searchbox", { name: "Buscar por nome ou @usuário" }).fill(bruno);
      const linha = pessoas.getByRole("button", { name: "Ver " + bruno });
      await esperarAFoto(linha.locator("[data-avatar] img"));
      await linha.click();
      await page.getByRole("dialog", { name: "Pessoa" }).getByRole("button", { name: "Denunciar foto" }).click();
      const confirmar = page.getByRole("dialog", { name: "Denunciar foto?" });
      await expect(confirmar).toBeVisible();
      await confirmar.getByRole("button", { name: "Denunciar e esconder" }).click();
      await expect(confirmar).toHaveCount(0);
      expect((await page.request.get(endereco)).status()).toBe(404);
      const denovo = await abrirPessoas(page);
      await denovo.getByRole("searchbox", { name: "Buscar por nome ou @usuário" }).fill(bruno);
      await expect(denovo.getByRole("button", { name: "Ver " + bruno }).locator("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
    });
  } finally {
    await outra.close();
    await semConta.close();
  }
});
