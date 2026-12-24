import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { esperarGravar, esperarOEfeitoDaFita } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// O que está em alta na busca vazia: docs/features/ql-11-em-alta.feature.
// A rota /api/em-alta pede as tendências às fontes falsas (e2e/apoio/fontes-falsas.mjs), com as
// respostas reais gravadas em 09/12/2026.

test("em alta: sem entrar na conta, a rota não responde", async ({ request }) => {
  // Act
  const resposta = await request.get("/api/em-alta");

  // Assert
  expect(resposta.status()).toBe(401);
});

test("em alta: com a conta, a rota traz os 5 primeiros de cada mídia, na ordem", async ({ page }) => {
  // Arrange
  await criarContaConfirmada(page);

  // Act
  const resposta = await page.request.get("/api/em-alta");

  // Assert
  expect(resposta.status()).toBe(200);
  const { fileiras, foraDoAr } = (await resposta.json()) as {
    fileiras: { midia: string; resultados: { titulo: string }[] }[];
    foraDoAr: string[];
  };
  expect(foraDoAr).toEqual([]);
  expect(fileiras.map((fileira) => [fileira.midia, fileira.resultados.length, fileira.resultados[0].titulo])).toEqual([
    ["filme", 5, "Vingadores: Doutor Destino"],
    ["serie", 5, "Signal"],
    ["jogo", 5, "Grand Theft Auto VI"],
    ["livro", 5, "Atomic Habits"],
  ]);
});

const CELULAR = { width: 390, height: 844 };
const COMPUTADOR = { width: 1280, height: 800 };

test("em alta: no celular, as fileiras na busca vazia, adicionar e buscar no lugar delas", { tag: "@celular" }, async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  // A busca com 2 letras ou mais é simulada, como nos outros testes da busca.
  await page.route("**/api/busca?**", (rota) =>
    rota.fulfill({
      json: {
        resultados: [{ id: "tmdb-filme-438631", midia: "filme", titulo: "Duna", tituloOriginal: null, ano: 2021, autoria: null, capa: null, nota: null }],
        foraDoAr: [],
      },
    }),
  );
  await page.goto("/busca");
  const campo = page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });
  const titulo = page.getByRole("heading", { name: "Em alta" });

  await test.step("as quatro fileiras, na ordem, com 5 títulos cada", async () => {
    const listas = page.getByRole("list", { name: /em alta$/ });
    await expect(listas).toHaveCount(4);
    expect(await listas.evaluateAll((todas) => todas.map((lista) => lista.getAttribute("aria-label")))).toEqual([
      "Filmes em alta",
      "Séries em alta",
      "Jogos em alta",
      "Livros em alta",
    ]);
    for (const lista of await listas.all()) await expect(lista.getByRole("listitem")).toHaveCount(5);
  });

  await test.step("a fileira rola para o lado, e a página não", async () => {
    const filmes = page.getByRole("list", { name: "Filmes em alta" });
    const medidas = await filmes.evaluate((lista) => ({
      fileiraRola: lista.scrollWidth > lista.clientWidth,
      paginaRola: document.documentElement.scrollWidth > window.innerWidth,
    }));
    expect(medidas).toEqual({ fileiraRola: true, paginaRola: false });
  });

  await test.step("adicionar um jogo em alta: entra como Quero, com o selo", async () => {
    const jogos = page.getByRole("list", { name: "Jogos em alta" });
    await esperarGravar(page, () =>
      jogos.getByRole("button", { name: "Adicionar Grand Theft Auto VI (jogo) ao backlog" }).click(),
    );
    await expect(page.getByText("Grand Theft Auto VI entrou no backlog como Quero.")).toBeVisible();
    await expect(jogos.getByRole("link", { name: "Grand Theft Auto VI (jogo), no backlog · Quero: ver o backlog" })).toBeVisible();
  });

  await test.step("tocar na capa abre a página do título, e a volta devolve o card", async () => {
    const card = page.getByRole("list", { name: "Filmes em alta" }).getByRole("listitem").filter({ hasText: "Cara-de-Barro" });
    await card.click({ position: { x: 60, y: 80 } });
    await expect(page).toHaveURL(/\/busca\/tmdb-filme-1400940$/);
    await expect(page.getByRole("heading", { level: 1, name: "Cara-de-Barro" })).toBeVisible();
    await page.getByRole("link", { name: "Busca", exact: true }).filter({ visible: true }).click();
    await expect(card.getByRole("link", { name: "Cara-de-Barro" })).toBeFocused();
  });

  await test.step("com 1 letra, a dica e o Em alta; com 2, os resultados no lugar", async () => {
    await campo.fill("d");
    await expect(page.getByRole("main").getByText("A busca começa a partir de 2 letras.").filter({ visible: true })).toBeVisible();
    await expect(titulo).toBeVisible();
    await campo.fill("du");
    await expect(page.getByRole("list", { name: "Fitas encontradas" })).toBeVisible();
    await expect(titulo).toHaveCount(0);
  });

  await test.step("apagar traz o Em alta de volta, ainda com o selo do jogo", async () => {
    await campo.fill("");
    await expect(titulo).toBeVisible();
    await expect(page.getByRole("link", { name: "Grand Theft Auto VI (jogo), no backlog · Quero: ver o backlog" })).toBeVisible();
  });

  await test.step("o Em alta sem problemas de acessibilidade", async () => {
    await esperarOEfeitoDaFita(page);
    const analise = await new AxeBuilder({ page }).analyze();
    expect(analise.violations).toEqual([]);
  });
});

test("em alta: adicionar com a capa cortada no alto da tela", { tag: "@celular" }, async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  await page.goto("/busca");
  const jogos = page.getByRole("list", { name: "Jogos em alta" });
  const botao = jogos.getByRole("button", { name: "Adicionar Grand Theft Auto VI (jogo) ao backlog" });
  await expect(botao).toBeVisible();
  await esperarOEfeitoDaFita(page);

  // Arrange: o botão a 150 px do alto, com a maior parte da capa para fora da tela.
  await botao.evaluate((alvo) => window.scrollBy({ top: alvo.getBoundingClientRect().top - 150, behavior: "instant" }));
  const antes = await page.evaluate(() => window.scrollY);

  // Act: a página rolava entre apertar e soltar o mouse, e o clique se perdia (17/12/2026).
  await esperarGravar(page, () => botao.click());

  // Assert
  await expect(page.getByText("Grand Theft Auto VI entrou no backlog como Quero.")).toBeVisible();
  expect(await page.evaluate(() => window.scrollY)).toBe(antes);
});

test("em alta: no computador, o campo vazio da barra leva à Busca", async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await criarContaConfirmada(page);

  await test.step("com o clique no campo vazio", async () => {
    await page.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" }).click();
    await expect(page).toHaveURL(/\/busca$/);
    await expect(page.getByRole("list", { name: /em alta$/ })).toHaveCount(4);
  });

  await test.step("o Tab rola a fileira até o título com o foco", async () => {
    // Numa janela estreita de computador, os 5 títulos não cabem lado a lado.
    await page.setViewportSize({ width: 800, height: 800 });
    const filmes = page.getByRole("list", { name: "Filmes em alta" });
    const botoes = filmes.getByRole("button", { name: /^Adicionar .* ao backlog$/ });
    await botoes.nth(3).focus();
    // O primeiro Tab vai para a seta de escolher o status, no mesmo card.
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    // O segundo, para o título do próximo card, que abre a página dele (24/12/2026).
    await expect(filmes.getByRole("listitem").nth(4).locator(".card-em-alta-link")).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(botoes.nth(4)).toBeFocused();
    await expect.poll(() => filmes.evaluate((lista) => lista.scrollLeft)).toBeGreaterThan(0);
  });
});

test("em alta: o primeiro acesso começa o backlog pelo que está em alta", async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page, undefined, { primeiroAcesso: "ficar" });
  const livros = page.getByRole("list", { name: "Em alta" });

  await esperarGravar(page, () => livros.getByRole("button", { name: "Adicionar Atomic Habits (livro) ao backlog" }).click());

  await expect(page.getByText("1 na estante")).toBeAttached();
  await expect(page.getByRole("list", { name: "Obras na estante" }).getByRole("listitem").first()).toContainText(
    "Atomic Habits",
  );
});
