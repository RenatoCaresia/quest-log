import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { criarContaConfirmada } from "./apoio/conta";

// A busca no navegador de verdade: docs/features/ql-02-busca.feature.
// As APIs de fora (TMDB, IGDB e Open Library) já são testadas com o MSW; aqui o Playwright
// responde no lugar da nossa rota /api/busca, para o teste não depender da internet.

const CELULAR = { width: 390, height: 844 };
const COMPUTADOR = { width: 1280, height: 800 };

type Resultado = { id: string; midia: string; titulo: string; ano: number | null; autoria: string | null; nota: number | null };

function resultado(id: string, midia: string, titulo: string, extra: Partial<Resultado> = {}) {
  return { id, midia, titulo, tituloOriginal: null, ano: null, autoria: null, capa: null, nota: null, ...extra };
}

const DUNA = [
  resultado("f1", "filme", "Duna", { ano: 2021, nota: 3.9 }),
  resultado("s1", "serie", "Duna: A Profecia", { ano: 2024 }),
  resultado("l1", "livro", "Duna", { autoria: "Frank Herbert", ano: 1965, nota: 4.3 }),
  resultado("l2", "livro", "O Messias de Duna", { autoria: "Frank Herbert", ano: 1969, nota: 3.9 }),
];

/** Responde no lugar de /api/busca: "duna" com os jogos fora do ar, "filmes" com 12 filmes. */
async function simularABusca(page: Page) {
  const termos: string[] = [];
  await page.route("**/api/busca?**", async (rota) => {
    const termo = new URL(rota.request().url()).searchParams.get("q") ?? "";
    termos.push(termo);
    const resultados =
      termo === "filmes"
        ? Array.from({ length: 12 }, (_, i) => resultado(`f${i + 1}`, "filme", `Filme ${i + 1}`))
        : DUNA;
    await rota.fulfill({ json: { resultados, foraDoAr: termo === "duna" ? ["jogo"] : [] } });
  });
  return termos;
}

/**
 * As capas entram com uma animação curta, e o axe mediria o contraste no meio dela, com o
 * texto ainda transparente. Espera as animações com fim (os carretéis giram sem parar).
 */
async function esperarAsCapasEntrarem(page: Page) {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animacao) => animacao.effect?.getComputedTiming().iterations !== Infinity)
        .map((animacao) => animacao.finished.catch(() => undefined)),
    ),
  );
}

test("busca: sem login, a rota não chama as APIs", async ({ request }) => {
  const resposta = await request.get("/api/busca?q=duna");

  expect(resposta.status()).toBe(401);
});

test("busca: no celular, a grade de capas, os filtros e o aviso", async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  const termos = await simularABusca(page);
  await page.goto("/busca");
  const grade = page.getByRole("list", { name: "Fitas encontradas" });

  await test.step("digitar duna busca uma vez só e mostra as capas", async () => {
    await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).pressSequentially("duna", { delay: 60 });
    await expect(grade.getByRole("button")).toHaveCount(4);
    expect(termos).toEqual(["duna"]);
    await expect(page.getByRole("status").filter({ hasText: "4 fitas encontradas" })).toBeAttached();
  });

  await test.step("os jogos fora do ar viram aviso, e o resto aparece", async () => {
    await expect(page.getByText("Não conseguimos buscar jogos agora. Mostrando o resto.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Jogos: fora do ar agora" })).toBeDisabled();
  });

  await test.step("tocar numa capa a destaca", async () => {
    const profecia = grade.getByRole("button", { name: /^Duna: A Profecia/ });
    await profecia.click();
    await expect(profecia).toHaveAttribute("aria-pressed", "true");
  });

  await test.step("o filtro de livros mostra só os livros", async () => {
    await page.getByRole("button", { name: "Livros: 2 resultados" }).click();
    await expect(grade.getByRole("button")).toHaveCount(2);
  });

  await test.step("sem problemas de acessibilidade", async () => {
    await esperarAsCapasEntrarem(page);
    const analise = await new AxeBuilder({ page }).analyze();
    expect(analise.violations).toEqual([]);
  });

  await test.step("sem rolagem para os lados", async () => {
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });
});

test("busca: no computador, a prateleira desce da estante", async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await criarContaConfirmada(page);
  await simularABusca(page);
  const campo = page.getByRole("combobox", { name: "Buscar filme, série, jogo ou livro" });
  const prateleira = page.getByRole("dialog", { name: "Resultados da busca" });

  await test.step("digitar abre a prateleira com até 8 capas e o Ver todas", async () => {
    await campo.fill("filmes");
    await expect(prateleira.getByRole("button", { name: /^Filme \d+/ })).toHaveCount(8);
    await expect(prateleira.getByRole("link", { name: "Ver todas as 12 →" })).toBeVisible();
  });

  await test.step("sem problemas de acessibilidade com a prateleira aberta", async () => {
    await esperarAsCapasEntrarem(page);
    const analise = await new AxeBuilder({ page }).analyze();
    expect(analise.violations).toEqual([]);
  });

  await test.step("a seta para baixo leva à primeira capa, e o Esc fecha", async () => {
    await campo.press("ArrowDown");
    await expect(prateleira.getByRole("button", { name: /^Filme 1,/ })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(prateleira.getByRole("button", { name: /^Filme 2,/ })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(prateleira).toBeHidden();
    await expect(campo).toBeFocused();
  });

  await test.step("o Ver todas abre a página de Busca com todas as fitas", async () => {
    await campo.click();
    await prateleira.getByRole("link", { name: "Ver todas as 12 →" }).click();
    await expect(page).toHaveURL(/\/busca\?q=filmes$/);
    await expect(page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button")).toHaveCount(12);
  });
});
