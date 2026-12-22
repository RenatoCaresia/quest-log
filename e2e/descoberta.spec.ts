import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { concluirPelaFicha, contaComOsItens, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";
import { ligarConquistas, OBRAS_INVENTADAS } from "./apoio/banco";
import { escutarOApp } from "./apoio/som";

// Descobrir uma conquista na ficha (QL-06): docs/features/ql-06-conquistas.feature, regras "a
// descoberta aparece na hora" e "a cena segue a música". As conquistas são inventadas, ligadas no
// banco local, e é o motor de verdade que as descobre.

const base = { tituloOriginal: null, ano: 2001, autoria: null, capa: null, nota: null };
const ZINCO: ItemDaBuscaFalsa = { ...base, midia: "filme", id: OBRAS_INVENTADAS.farolDeZinco, titulo: "Farol de Zinco" };
const SAL: ItemDaBuscaFalsa = { ...base, midia: "filme", id: OBRAS_INVENTADAS.farolDeSal, titulo: "Farol de Sal" };
const PORTA: ItemDaBuscaFalsa = { ...base, midia: "jogo", id: OBRAS_INVENTADAS.portaLeste, titulo: "Porta Leste" };
const MARE: ItemDaBuscaFalsa = { ...base, midia: "livro", id: OBRAS_INVENTADAS.mareCheia, titulo: "Maré de Vidro" };

const caixa = (page: Page) => page.locator(".comemoracao");
const telinha = (page: Page) => page.getByRole("dialog", { name: /desbloqueada/ });
const naCaixa = (page: Page) => page.locator(".descoberta-na-caixa");

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test.beforeAll(() => ligarConquistas());

test("descobrir: a segunda obra abre a telinha, com o som, a soma do XP e as duas obras", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  const som = await escutarOApp(page);
  await contaComOsItens(page, [ZINCO, SAL]);

  await test.step("a primeira obra comemora como sempre, sem nenhuma pista", async () => {
    await page.goto(`/backlog/${ZINCO.id}`);
    await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
    await expect(caixa(page).getByRole("heading", { name: "Filme concluído" })).toBeVisible();
    await esperarOEfeitoDaFita(page);
    await expect(page.locator(".telinha")).toHaveCount(0);
    expect(await page.content()).not.toMatch(/Dois Faróis|conquista/i);
  });

  await test.step("a segunda descobre: a conquista, o nível e a soma numa telinha só", async () => {
    await page.goto(`/backlog/${SAL.id}`);
    await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
    await som.zerar();
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    await expect(telinha(page)).toBeVisible();
    await expect(telinha(page)).toHaveAccessibleName("Conquista desbloqueada Dois Faróis");
    await expect(telinha(page)).toHaveAccessibleDescription("+500 XP, Você chegou ao nível 2, Conquista desbloqueada: Dois Faróis, Incomum, +1.000 XP");
    await esperarOEfeitoDaFita(page);
    await expect(telinha(page)).toContainText("Um pisca. O outro responde.");
    await expect(telinha(page)).toContainText("500 do filme e 1.000 da conquista. +1.500 XP no total");
    await expect(telinha(page).locator(".comemoracao-nivel")).toContainText("1.000 de 2.000 XP");
    expect((await som.ouvido()).pico).toBeGreaterThan(0.01);
    await semViolacoes(page);
  });

  await test.step("Como desbloqueei? mostra as duas obras", async () => {
    await telinha(page).getByRole("button", { name: "Como desbloqueei?" }).click();
    await expect(telinha(page).getByRole("listitem")).toHaveText(["Farol de Zinco Filme", "Farol de Sal Filme"]);
    await semViolacoes(page);
  });

  await test.step("Continuar volta à ficha, e a linha da caixa abre a telinha de novo, em silêncio", async () => {
    await telinha(page).getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(naCaixa(page)).toHaveAccessibleName("Conquista Incomum Dois Faróis +1.000 XP");
    await som.zerar();
    await naCaixa(page).click();
    await expect(telinha(page)).toContainText("Um pisca. O outro responde.");
    await expect(telinha(page).locator(".comemoracao-nivel")).toHaveCount(0);
    await telinha(page).getByRole("button", { name: "Voltar" }).click();
    await expect(naCaixa(page)).toBeFocused();
    expect((await som.ouvido()).notas).toBe(0);
  });

  await test.step("e ela está no Perfil", async () => {
    await page.goto("/perfil");
    await expect(page.getByRole("region", { name: "Conquistas" }).getByRole("list", { name: "Mais recentes" }).getByRole("button")).toHaveAccessibleName(/^Dois Faróis Incomum/);
  });
});

test("descobrir duas de uma vez: uma telinha só, e fechar no meio cala a música e mostra tudo", async ({ page }) => {
  test.slow();
  const som = await escutarOApp(page);
  await contaComOsItens(page, [PORTA]);
  await page.goto(`/backlog/${PORTA.id}`);

  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
  await expect(telinha(page)).toHaveAccessibleName("2 conquistas desbloqueadas +2.000 XP");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  // A caixa já está no fim, e nada mais toca nem se mexe.
  await expect(caixa(page)).not.toHaveAttribute("data-animando", "true");
  await expect(naCaixa(page)).toHaveAccessibleName("2 conquistas Ver cada uma +2.000 XP");
  await page.waitForTimeout(400);
  await som.zerar();
  await page.waitForTimeout(1500);
  expect(await som.ouvido()).toMatchObject({ notas: 0 });
  expect((await som.ouvido()).pico).toBeLessThan(0.01);

  await naCaixa(page).click();
  await expect(telinha(page).getByRole("heading", { level: 3 })).toHaveText(["Três Portas", "Luz Acesa"]);
  await semViolacoes(page);
});

test("descobrir uma Lendária com menos movimento: a telinha já aparece pronta", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await contaComOsItens(page, [MARE]);
  await page.goto(`/backlog/${MARE.id}`);

  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));

  await expect(telinha(page)).toHaveAccessibleName("Conquista desbloqueada O Último Farol");
  await expect(telinha(page).getByRole("button", { name: "Continuar" })).toBeEnabled();
  await expect(telinha(page).locator(".telinha-fagulha, .telinha-poeira, .telinha-anel")).toHaveCount(0);
  await expect(page.locator(".subida-de-nivel")).toHaveCount(0);
  await semViolacoes(page);
});

// Achado no protótipo das quests e das metas (21/12/2026): com o celular deitado, ou baixo, o painel rolava
// inteiro, e o "Continuar" ficava fora da tela.
test("descobrir num celular baixo ou deitado: o X e o Continuar ficam à vista, e só o meio rola", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await contaComOsItens(page, [MARE]);
  await page.goto(`/backlog/${MARE.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
  await expect(telinha(page)).toBeVisible();

  for (const tamanho of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
    await page.setViewportSize(tamanho);
    for (const nome of ["Fechar", "Continuar"]) await expect(telinha(page).getByRole("button", { name: nome })).toBeInViewport({ ratio: 1 });
  }
  await telinha(page).getByRole("button", { name: "Como desbloqueei?" }).click();
  await expect(telinha(page).getByRole("listitem").last()).toBeInViewport({ ratio: 1 });
  await expect(telinha(page).getByRole("button", { name: "Continuar" })).toBeInViewport({ ratio: 1 });
});

// Achado pelo Renato em 17/12/2026, num iPhone: uma moldura azul em volta do nome da conquista. Ao
// abrir, a telinha leva o foco para o nome, e o leitor de tela o anuncia. No iPhone, um botão tocado
// não recebe o foco, e o Safari trata o do nome como se viesse do teclado. Aqui, o Tab faz esse papel.
test("descobrir: no toque, os títulos que recebem o foco não ganham moldura; no teclado, sim", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await contaComOsItens(page, [MARE]);
  await page.goto(`/backlog/${MARE.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
  const esperado = test.info().project.name === "celular" ? "none" : "solid";
  const moldura = async (titulo: Locator) => {
    await page.keyboard.press("Tab");
    await titulo.focus();
    return titulo.evaluate((elemento) => getComputedStyle(elemento).outlineStyle);
  };

  expect(await moldura(telinha(page).getByRole("heading", { name: "O Último Farol" }))).toBe(esperado);
  await telinha(page).getByRole("button", { name: "Continuar" }).click();
  expect(await moldura(caixa(page).getByRole("heading", { name: "Livro concluído" }))).toBe(esperado);
});
