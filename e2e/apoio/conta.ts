import { expect, type Page } from "@playwright/test";
import { linkDoEmail } from "./mailpit";

// Senha de teste: só existe no Supabase local, que é apagado e recriado à vontade.
export const SENHA_DE_TESTE = "senha-de-teste-e2e";

/** Um e-mail que nunca se repete, para cada teste ter a própria conta. */
export function emailNovo() {
  const sorteio = Math.random().toString(36).slice(2, 8);
  return `e2e-${Date.now()}-${sorteio}@questlog.test`;
}

export async function preencherEEnviar(page: Page, email: string, botao: "Criar conta" | "Entrar") {
  await page.getByLabel("E-mail", { exact: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(SENHA_DE_TESTE);
  await page.getByRole("button", { name: botao }).click();
}

/**
 * Sai da conta. No computador o botão fica na barra de cima; no celular ele fica na tela do
 * Perfil (S2-02), então o teste vai até lá antes.
 */
export async function sair(page: Page) {
  const botao = page.getByRole("button", { name: "Sair" });
  if (!(await botao.isVisible())) await page.goto("/perfil");
  await page.getByRole("button", { name: "Sair" }).click();
}

/**
 * Cria uma conta pela tela e confirma pelo link do e-mail. A conta nova passa pelo primeiro
 * acesso (S2-01): por padrão o teste escolhe "Agora não" e termina logado, no Início; com
 * { primeiroAcesso: "ficar" }, termina no primeiro acesso, sem nada no backlog.
 */
export async function criarContaConfirmada(
  page: Page,
  email = emailNovo(),
  { primeiroAcesso = "pular" }: { primeiroAcesso?: "pular" | "ficar" } = {},
) {
  await page.goto("/criar-conta");
  await preencherEEnviar(page, email, "Criar conta");
  await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();

  await page.goto(await linkDoEmail(email));
  await expect(page).toHaveURL(/\/primeiro-acesso$/);
  if (primeiroAcesso === "pular") {
    await page.getByRole("button", { name: "Agora não" }).click();
    await expect(page).toHaveURL(/\/inicio$/);
  }
  return email;
}
