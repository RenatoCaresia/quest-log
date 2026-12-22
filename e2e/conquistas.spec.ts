import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { darConquistasAntigas, darDescobertas } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// As conquistas secretas no Perfil (QL-06): docs/features/ql-06-conquistas.feature, regras "nada conta
// que existe um segredo antes da descoberta" e "o Perfil guarda só o que eu descobri". Tudo aqui é
// inventado. O app ainda não descobre nada: as descobertas entram direto no banco local.

const secao = (page: Page) => page.getByRole("region", { name: "Conquistas" });
const lista = (page: Page) => page.getByRole("list", { name: "Conquistas descobertas" }).getByRole("listitem");
const filtro = (page: Page, raridade: string) => page.getByRole("group", { name: "Filtrar por raridade" }).getByRole("button", { name: raridade });

/** 4 descobertas, em 4 dias, com as duas Incomuns separadas. Ao meio-dia em São Paulo. */
const QUATRO = [
  { nome: "Dois Faróis", em: "2025-03-03T15:00:00Z" },
  { nome: "Três Portas", em: "2025-05-20T15:00:00Z" },
  { nome: "Luz Acesa", em: "2025-08-12T15:00:00Z" },
  { nome: "O Último Farol", em: "2025-11-02T15:00:00Z" },
] as const;

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** Nada na tela, no HTML nem no que o servidor mandou fala destas conquistas. */
async function semPista(page: Page, nomes: readonly string[]) {
  const html = await page.content();
  for (const nome of nomes) expect(html).not.toContain(nome);
}

test("conquistas: sem nenhuma descoberta, o Perfil não conta que elas existem, nem pelo endereço", async ({ page }) => {
  await criarContaConfirmada(page);

  await test.step("o Perfil não tem a seção", async () => {
    await page.goto("/perfil");
    await expect(page.getByRole("region", { name: "Minha trajetória" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/conquista|descobert/i);
  });

  await test.step("quem adivinha o endereço da coleção vai para o Perfil", async () => {
    await page.goto("/perfil/conquistas");
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByRole("heading", { name: "Seu perfil" })).toBeVisible();
    await expect(page.locator("main")).not.toContainText(/conquista|descobert/i);
  });
});

test("conquistas: quem tinha as antigas continua com o XP, e elas não aparecem", async ({ page }) => {
  darConquistasAntigas(await criarContaConfirmada(page));

  await page.goto("/perfil");

  // Os 1.000 XP das duas, que levam ao nível 2.
  await expect(page.getByRole("region", { name: "Cartão de identidade" })).toContainText("Nível 2, Aprendiz, 1.000 XP no total");
  await expect(secao(page)).toHaveCount(0);
});

test("conquistas: o Perfil, a coleção com o filtro e o detalhe mostram só o que a pessoa descobriu", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  darDescobertas({ email: await criarContaConfirmada(page), descobertas: [...QUATRO] });

  await test.step("no Perfil, depois do cartão, dos favoritos, de Atualmente e da trajetória: a quantidade, as raridades e a mais recente", async () => {
    await page.goto("/perfil");
    await expect(secao(page).getByText("4 descobertas")).toBeVisible();
    await expect(secao(page).getByRole("list", { name: "Por raridade" }).getByRole("link")).toHaveText(["2 Incomum", "1 Rara", "0 Épica", "1 Lendária"]);
    await expect(secao(page).getByRole("button")).toHaveAccessibleName("Mais recente O Último Farol Lendária · 2 de novembro de 2025 +5.000 XP");
    const titulos = page.getByRole("main").getByRole("heading", { level: 2 });
    await expect(titulos).toHaveText(["Meus favoritos", "Atualmente", "Minha trajetória", "Metas e quests", "Conquistas", "Minha conta"]);
    // O nível fica só no cartão, que vem antes de tudo (docs/features/ql-13-perfil.feature).
    const [doCartao, daSecao] = await Promise.all([page.getByRole("region", { name: "Cartão de identidade" }).boundingBox(), secao(page).boundingBox()]);
    expect(doCartao!.y).toBeLessThan(daSecao!.y);
    await semViolacoes(page);
  });

  await test.step("tocar em Incomum abre a coleção só com as duas", async () => {
    await secao(page).getByRole("link", { name: "2 Incomum" }).click();
    await expect(page).toHaveURL(/\/perfil\/conquistas\?raridade=incomum$/);
    await expect(lista(page)).toHaveText([/^Luz Acesa/, /^Dois Faróis/]);
    await expect(page.getByRole("status").filter({ hasText: "2 Incomuns" })).toBeVisible();
    await semViolacoes(page);
  });

  await test.step("tocar em Épica diz que não há nenhuma, e Mostrar todas volta às quatro", async () => {
    await filtro(page, "Épica").click();
    await expect(page.getByText("Nenhuma Épica descoberta até agora")).toBeVisible();
    await expect(lista(page)).toHaveCount(0);
    await page.getByRole("button", { name: "Mostrar todas" }).click();
    await expect(lista(page)).toHaveText([/^O Último Farol/, /^Luz Acesa/, /^Três Portas/, /^Dois Faróis/]);
    await expect(filtro(page, "Épica")).toBeFocused();
    await semViolacoes(page);
  });

  await test.step("o detalhe mostra a frase, a data, o XP e as obras, e fechar volta ao mesmo ponto", async () => {
    const cartao = lista(page).getByRole("button", { name: /^Três Portas/ });
    await cartao.scrollIntoViewIfNeeded();
    const altura = await page.evaluate(() => window.scrollY);
    await cartao.click();
    const detalhe = page.getByRole("dialog", { name: "Três Portas" });
    await expect(detalhe).toContainText("Todas davam para o mesmo lugar.");
    await expect(detalhe).toContainText("Rara · +1.500 XP");
    await expect(detalhe).toContainText("Descoberta em 20 de maio de 2025");
    await expect(detalhe.getByRole("listitem")).toHaveText(["Porta Norte Filme", "Porta Sul Livro", "Porta Leste Jogo"]);
    await semViolacoes(page);
    await page.keyboard.press("Escape");
    await expect(detalhe).toHaveCount(0);
    await expect(cartao).toBeFocused();
    expect(await page.evaluate(() => window.scrollY)).toBe(altura);
  });

  await test.step("a volta leva ao Perfil", async () => {
    await page.getByRole("link", { name: "Perfil", exact: true }).first().click();
    await expect(page).toHaveURL(/\/perfil$/);
  });
});

test("conquistas: cada conta só recebe as próprias descobertas", async ({ page, browser }) => {
  test.slow();
  // Ana descobriu as quatro; Bruno, só Dois Faróis.
  const daAna = await criarContaConfirmada(page);
  const outra = await browser.newContext();
  const paginaDoBruno = await outra.newPage();
  const doBruno = await criarContaConfirmada(paginaDoBruno);
  darDescobertas({ email: daAna, descobertas: [...QUATRO] }, { email: doBruno, descobertas: [QUATRO[0]] });

  await paginaDoBruno.goto("/perfil");
  await expect(secao(paginaDoBruno).getByText("1 descoberta")).toBeVisible();
  await semPista(paginaDoBruno, ["Três Portas", "Luz Acesa", "O Último Farol", "segredos"]);

  await paginaDoBruno.goto("/perfil/conquistas");
  await expect(lista(paginaDoBruno)).toHaveText([/^Dois Faróis/]);
  await semPista(paginaDoBruno, ["Três Portas", "Luz Acesa", "O Último Farol", "segredos"]);
  await outra.close();

  await page.goto("/perfil");
  await expect(secao(page).getByText("4 descobertas")).toBeVisible();
});
