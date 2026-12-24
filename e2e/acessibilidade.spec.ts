import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarOEfeitoDaFita } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// O axe confere a página contra as regras da WCAG 2.2, níveis A e AA: contraste,
// rótulos, nomes de botões e links, estrutura de títulos, atributos ARIA…
const REGRAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function violacoes(page: Page) {
  // O conteúdo toma o lugar do esqueleto aos poucos: no meio do caminho, o axe mediria as letras apagadas.
  await esperarOEfeitoDaFita(page);
  const resultado = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
  // Só o essencial de cada violação, para a mensagem de erro dizer o que corrigir e onde.
  return resultado.violations.map((violacao) => ({
    regra: violacao.id,
    impacto: violacao.impact,
    onde: violacao.nodes.map((no) => no.target.join(" ")),
  }));
}

for (const caminho of ["/", "/entrar", "/criar-conta", "/esqueci-a-senha", "/endereco-que-nao-existe"]) {
  test(`acessibilidade: ${caminho} sem violações`, { tag: "@celular" }, async ({ page }) => {
    await page.goto(caminho);
    // "Um projeto Astralyze" só na página de entrar (05/12/2026).
    await expect(page.locator("p", { hasText: "Um projeto Astralyze" })).toHaveCount(caminho === "/entrar" ? 1 : 0);
    expect(await violacoes(page)).toEqual([]);
  });
}

test("acessibilidade: o Início, com a barra do app, sem violações", { tag: "@celular" }, async ({ page }) => {
  await criarContaConfirmada(page);
  // No computador, espera o chip do perfil chegar; no celular, a barra de fitas.
  const celular = test.info().project.name === "celular";
  await expect(
    celular ? page.getByRole("navigation", { name: "Principal" }) : page.getByRole("link", { name: /Seu perfil/ }),
  ).toBeVisible();
  expect(await violacoes(page)).toEqual([]);
});
