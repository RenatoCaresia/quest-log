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
  // O Next guarda a tela anterior escondida no documento, e a da conta (QL-12) também tem um "E-mail" e
  // uma "Senha": só vale o que está visível.
  await page.getByLabel("E-mail", { exact: true }).filter({ visible: true }).fill(email);
  await page.getByLabel("Senha", { exact: true }).filter({ visible: true }).fill(SENHA_DE_TESTE);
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

const SERVIDORES_DE_CAPAS = /^https:\/\/(image\.tmdb\.org|images\.igdb\.com|covers\.openlibrary\.org)\//;
const CAPA_DE_MENTIRA = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 3"><rect width="2" height="3" fill="#333"/></svg>';

/**
 * As capas não vêm da internet. Com a Open Library lenta, as do "Em alta" ocupavam a fila de rede
 * do navegador, o pré-carregamento do Next esperava atrás delas, e um clique levava mais de 5 s
 * para trocar de tela: era o teste que às vezes falhava (15/12/2026). Uma rota do próprio teste,
 * registrada depois, continua valendo primeiro.
 */
async function simularAsCapas(page: Page) {
  await page.route(SERVIDORES_DE_CAPAS, (rota) => rota.fulfill({ contentType: "image/svg+xml", body: CAPA_DE_MENTIRA }));
}

/**
 * Espera um elemento responder ao toque, depois de um carregamento completo: o endereço muda antes
 * de o CSS e o JavaScript chegarem. Sem o CSS, as duas barras aparecem, e sem o JavaScript, um toque
 * não faz nada. Era o teste que às vezes falhava num computador lento (15/12/2026). O React marca
 * cada elemento que já assumiu com uma propriedade "__react…".
 */
export async function esperarResponder(page: Page, seletor: string) {
  await page.waitForLoadState("load");
  await page.waitForFunction((procurado) => {
    const elemento = document.querySelector(procurado);
    return elemento !== null && Object.keys(elemento).some((chave) => chave.startsWith("__react"));
  }, seletor);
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
  await simularAsCapas(page);
  await page.goto("/criar-conta");
  await preencherEEnviar(page, email, "Criar conta");
  await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();

  await page.goto(await linkDoEmail(email));
  await expect(page).toHaveURL(/\/primeiro-acesso$/);
  await esperarResponder(page, ".primeira-locacao");
  if (primeiroAcesso === "ficar") {
    await page.getByRole("button", { name: "Começar", exact: true }).click();
    await page.getByRole("heading", { name: "Como podemos te chamar?" }).waitFor();
    await page.getByRole("button", { name: "Agora não" }).click();
    await expect(page.getByRole("searchbox")).toBeVisible();
  } else {
    // Com o servidor recém-ligado, a página leva segundos para responder, e um clique antes disso só chega
    // depois: o teste desistia esperando o Início.
    await page.getByRole("button", { name: "Agora não" }).click();
    // O "Agora não" grava no Supabase Auth antes de desviar: com o servidor recém-ligado, só essa resposta
    // levou 4,7 s, e o desvio passava dos 5 s de espera do expect.
    await expect(page).toHaveURL(/\/inicio$/, { timeout: 15_000 });
    // O "Agora não" abre o Início num carregamento completo.
    await esperarResponder(page, ".linha-da-busca");
  }
  return email;
}
