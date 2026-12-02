import { expect, test } from "@playwright/test";
import { criarContaConfirmada, emailNovo, preencherEEnviar } from "./apoio/conta";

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
    await page.getByRole("button", { name: "Sair" }).click();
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
  await page.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/entrar$/);

  await page.goto("/criar-conta");
  await preencherEEnviar(page, email, "Criar conta");
  // O Next também tem um role="alert" (o anunciador de troca de página), por isso o filtro.
  await expect(
    page.getByRole("alert").filter({ hasText: "Esse e-mail já tem uma conta" }),
  ).toBeVisible();
});
