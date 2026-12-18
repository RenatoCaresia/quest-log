import { expect, test, type Page } from "@playwright/test";
import { criarContaConfirmada } from "./apoio/conta";

// Registra a animação da capa, que pode terminar antes de o servidor entregar toda a página.
// A implementação original de animate continua cuidando dos quadros e do fim da vinheta.
async function observarAbertura(page: Page, pular = false) {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.addInitScript((pular: boolean) => {
    const iniciar = Element.prototype.animate;
    Element.prototype.animate = function (quadros, opcoes) {
      const efeito = iniciar.call(this, quadros, opcoes);
      if (this.id === "ql-abertura") {
        sessionStorage.setItem("teste:capas", String(Number(sessionStorage.getItem("teste:capas")) + 1));
        const comecou = performance.now();
        const guardarADuracao = () => sessionStorage.setItem("teste:duracao", String(Math.round(performance.now() - comecou)));
        efeito.addEventListener("finish", () => sessionStorage.setItem("teste:terminou", "sim"));
        efeito.addEventListener("finish", guardarADuracao, { once: true });
        efeito.addEventListener("cancel", guardarADuracao, { once: true });
        if (pular) {
          queueMicrotask(() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
        }
      }
      return efeito;
    };
  }, pular);
}

/** Quanto a vinheta ficou na tela, em milissegundos; 0 enquanto ela não acaba. */
function duracao(page: Page) {
  return page.evaluate(() => Number(sessionStorage.getItem("teste:duracao")));
}

function aberturas(page: Page) {
  return page.evaluate(() => Number(sessionStorage.getItem("teste:capas")));
}

test("a entrada pública termina sozinha e não se repete na mesma aba", { tag: "@celular" }, async ({ page }) => {
  await observarAbertura(page);
  await page.goto("/");
  const capa = page.locator("#ql-abertura");
  await expect(capa).toHaveCount(1);
  // Num computador lento, o primeiro quadro atrasa e quem encerra é o limite de segurança, e não o fim
  // da animação. Nos dois casos, a vinheta toca até a capa começar a sair (1786 ms), sem corte no meio.
  await expect.poll(() => duracao(page)).toBeGreaterThanOrEqual(1786);
  await expect(capa).toBeHidden();
  await page.reload();
  await page.goto("/");
  await expect(capa).toBeHidden();
  expect(await aberturas(page)).toBe(1);
});

test("Escape pula a vinheta e libera a página", async ({ page }) => {
  await observarAbertura(page, true);
  await page.goto("/");
  expect(await aberturas(page)).toBe(1);
  await expect(page.locator("#ql-abertura")).toBeHidden();
  expect(await page.evaluate(() => sessionStorage.getItem("teste:terminou"))).toBeNull();
  await expect(page.getByRole("link", { name: "Entrar", exact: true })).toBeVisible();
});

test("movimento reduzido e links diretos dispensam a vinheta", async ({ page }) => {
  await observarAbertura(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator("#ql-abertura")).toBeHidden();
  expect(await aberturas(page)).toBe(0);
  const login = await page.context().newPage();
  await observarAbertura(login);
  await login.goto("/entrar");
  expect(await aberturas(login)).toBe(0);
  await login.close();
});

test("o cadastro não toca a vinheta no meio do fluxo, mas uma nova entrada logada toca", async ({ page }) => {
  await observarAbertura(page, true);
  await criarContaConfirmada(page);
  expect(await aberturas(page)).toBe(0);
  // A nova aba compartilha os cookies de autenticação, com sua própria sessão de navegação.
  const nova = await page.context().newPage();
  await observarAbertura(nova, true);
  await nova.goto("/");
  await expect(nova).toHaveURL(/\/inicio$/);
  expect(await aberturas(nova)).toBe(1);
  await expect(nova.locator("#ql-abertura")).toBeHidden();
  await nova.close();
});
