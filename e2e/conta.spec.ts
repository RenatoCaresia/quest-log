import { expect, test, type Locator, type Page } from "@playwright/test";
import { criarContaConfirmada, emailNovo, preencherEEnviar, sair } from "./apoio/conta";
import { esvaziarACaixa, linkDoEmail } from "./apoio/mailpit";

// O caminho inteiro da conta, como uma pessoa faria: docs/features/ql-01-conta.feature
// e docs/features/s1-02-paginas-protegidas.feature.
test("conta: criar, confirmar pelo e-mail, sair e entrar de novo", async ({ page }) => {
  const email = emailNovo();

  await test.step("sem login, o Início leva para a tela de entrar", async () => {
    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/entrar\?proximo=%2Finicio$/);
  });

  await test.step("criar a conta e confirmar pelo link do e-mail", async () => {
    await criarContaConfirmada(page, email);
    await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();
  });

  await test.step("sair encerra a sessão", async () => {
    await sair(page);
    await expect(page).toHaveURL(/\/entrar$/);
    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/entrar\?proximo=%2Finicio$/);
  });

  await test.step("entrar de novo volta para a página que eu queria", async () => {
    await page.goto("/backlog");
    await expect(page).toHaveURL(/\/entrar\?proximo=%2Fbacklog$/);
    await preencherEEnviar(page, email, "Entrar");
    await expect(page).toHaveURL(/\/backlog$/);
    await expect(page.getByRole("heading", { name: "Backlog" })).toBeVisible();
  });
});

test("conta: e-mail que já tem conta mostra o aviso", async ({ page }) => {
  const email = await criarContaConfirmada(page);
  await sair(page);
  await expect(page).toHaveURL(/\/entrar$/);

  await page.goto("/criar-conta");
  await preencherEEnviar(page, email, "Criar conta");
  // O Next também tem um role="alert" (o anunciador de troca de página), por isso o filtro.
  await expect(
    page.getByRole("alert").filter({ hasText: "Esse e-mail já tem uma conta" }),
  ).toBeVisible();
});

// O Auth exige a senha de agora para trocar a senha (QL-12), menos para quem chega pelo link do e-mail.
test("conta: criar uma senha nova pelo link do e-mail, sem lembrar a de antes", async ({ page }) => {
  const email = await criarContaConfirmada(page);
  await sair(page);
  await expect(page).toHaveURL(/\/entrar$/);
  await esvaziarACaixa(email);

  await page.goto("/esqueci-a-senha");
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Enviar link" }).click();
  await expect(page.getByText(email)).toBeVisible();

  await page.goto(await linkDoEmail(email));
  await expect(page).toHaveURL(/\/senha-nova$/);
  await page.getByLabel("Senha nova").fill("outra-senha-e2e");
  await page.getByRole("button", { name: "Salvar e entrar" }).click();
  await expect(page).toHaveURL(/\/(inicio|primeiro-acesso)$/);
});

/** Onde ficam as partes da tela de entrar ou criar conta, em pixels da janela. */
async function medirAConta(page: Page, botao: "Entrar" | "Criar conta") {
  const abas = page.getByRole("navigation", { name: "Conta" });
  // O Next guarda a página anterior escondida no documento: só vale o que está visível.
  const caixa = async (alvo: Locator) => {
    const medida = await alvo.filter({ visible: true }).boundingBox();
    if (!medida) throw new Error("Uma parte da tela não apareceu.");
    return medida;
  };
  return {
    cartao: await caixa(abas.locator("..")),
    titulo: await caixa(page.getByRole("heading", { level: 1 })),
    email: await caixa(page.getByLabel("E-mail", { exact: true })),
    senha: await caixa(page.getByLabel("Senha", { exact: true })),
    botao: await caixa(page.getByRole("button", { name: botao })),
    logo: await caixa(page.getByRole("img", { name: "Quest Log" })),
  };
}

// Achado pelo Renato em 17/12/2026: a tela pulava de altura ao trocar de aba, e, no celular, o
// formulário ficava embaixo da dobra. As alturas são as que sobram com as barras do navegador.
test.describe("conta: a tela de entrar e a de criar conta", () => {
  const TELAS = [
    { nome: "no iPhone, com as barras do Safari", width: 390, height: 664 },
    { nome: "num iPhone SE", width: 375, height: 553 },
    { nome: "num Android estreito", width: 360, height: 640 },
    { nome: "no notebook", width: 1366, height: 650 },
    { nome: "num monitor", width: 1920, height: 950 },
  ];

  for (const { nome, ...tamanho } of TELAS) {
    test(`${nome}, as duas ficam no mesmo lugar, com o formulário inteiro à vista`, async ({ page }) => {
      await page.setViewportSize(tamanho);
      await page.goto("/entrar");
      await expect(page.getByRole("heading", { name: "Que bom te ver de novo" })).toBeVisible();
      const entrar = await medirAConta(page, "Entrar");

      await page.getByRole("link", { name: "Criar conta" }).click();
      await expect(page.getByRole("heading", { name: "Crie sua conta" })).toBeVisible();
      const criar = await medirAConta(page, "Criar conta");

      // O título muda de largura com o texto; a altura e a posição, não.
      expect({ ...criar, titulo: { ...criar.titulo, width: 0 } }).toEqual({ ...entrar, titulo: { ...entrar.titulo, width: 0 } });
      expect(entrar.cartao.y).toBeGreaterThanOrEqual(0);
      expect(entrar.botao.y + entrar.botao.height).toBeLessThanOrEqual(tamanho.height);
      expect(await page.evaluate(() => window.scrollY)).toBe(0);
    });
  }
});
