import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarGravar, esperarOEfeitoDaFita, medir } from "./apoio/backlog";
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

// Os ids no formato que a busca dá a cada fonte: o banco só aceita esses (QL-03).
const DUNA = [
  resultado("tmdb-filme-438631", "filme", "Duna", { ano: 2021, nota: 3.9 }),
  resultado("tmdb-serie-90228", "serie", "Duna: A Profecia", { ano: 2024 }),
  resultado("ol-OL893415W", "livro", "Duna", { autoria: "Frank Herbert", ano: 1965, nota: 4.3 }),
  resultado("ol-OL893526W", "livro", "O Messias de Duna", { autoria: "Frank Herbert", ano: 1969, nota: 3.9 }),
];

/**
 * Responde no lugar de /api/busca: "duna" com os jogos fora do ar, "filmes" com 14 filmes. O
 * `noBacklog` é lido a cada resposta: o teste anota nele o que salvou, como o servidor faria.
 */
async function simularABusca(page: Page, noBacklog: Record<string, string> = {}) {
  const termos: string[] = [];
  await page.route("**/api/busca?**", async (rota) => {
    const termo = new URL(rota.request().url()).searchParams.get("q") ?? "";
    termos.push(termo);
    const resultados =
      termo === "filmes"
        ? Array.from({ length: 14 }, (_, i) => resultado(`tmdb-filme-${i + 1}`, "filme", `Filme ${i + 1}`))
        : DUNA;
    await rota.fulfill({ json: { resultados, foraDoAr: termo === "duna" ? ["jogo"] : [], noBacklog } });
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

// O campo de busca chega uma vez só na página. O fallback do Suspense trazia um segundo campo,
// e o React troca um pelo outro um pouco depois de a página aparecer: o que já tinha sido
// digitado no primeiro se perdia, e a busca nunca saía (o teste do celular que às vezes falhava).
test("busca: o campo chega uma vez só, e o que foi digitado não se perde", async ({ page }) => {
  await criarContaConfirmada(page);

  const html = await (await page.request.get("/busca")).text();

  expect(html.match(/id="campo-do-computador"/g) ?? []).toHaveLength(1);
});

test("busca: no celular, a lista compacta, os filtros e o aviso", { tag: "@celular" }, async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  const termos = await simularABusca(page);
  await page.goto("/busca");
  const lista = page.getByRole("list", { name: "Fitas encontradas" });

  await test.step("digitar duna busca uma vez só e mostra as linhas", async () => {
    await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).pressSequentially("duna", { delay: 60 });
    await expect(lista.getByRole("button", { name: /^Adicionar .* ao backlog$/ })).toHaveCount(4);
    expect(termos).toEqual(["duna"]);
    await expect(page.getByRole("status").filter({ hasText: "4 fitas encontradas" })).toBeAttached();
  });

  await test.step("os jogos fora do ar viram aviso, e o resto aparece", async () => {
    await expect(page.getByText("Não conseguimos buscar jogos agora. Mostrando o resto.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Jogos: fora do ar agora" })).toBeDisabled();
  });

  await test.step("o filtro de livros mostra só os livros", async () => {
    await page.getByRole("button", { name: "Livros: 2 resultados" }).click();
    await expect(lista.getByRole("button", { name: /^Adicionar .* ao backlog$/ })).toHaveCount(2);
  });

  await test.step("sem problemas de acessibilidade", async () => {
    await esperarAsCapasEntrarem(page);
    await esperarOEfeitoDaFita(page);
    const analise = await new AxeBuilder({ page }).analyze();
    expect(analise.violations).toEqual([]);
  });

  await test.step("sem rolagem para os lados", async () => {
    const sobra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(sobra).toBeLessThanOrEqual(0);
  });

  await test.step("pelo menos 6 resultados na tela, sem rolar", async () => {
    await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("filmes");
    await expect(lista.getByRole("button", { name: /^Adicionar Filme .* ao backlog$/ })).toHaveCount(14);
    await esperarAsCapasEntrarem(page);
    // Conta as linhas inteiras acima da barra de fitas, que fica por cima do fim da página.
    // (O papel acha só a barra visível: a estante do computador também se chama "Principal".)
    const barra = await page.getByRole("navigation", { name: "Principal" }).boundingBox();
    const naTela = await lista
      .getByRole("listitem")
      .evaluateAll((linhas, topoDaBarra) => linhas.filter((linha) => linha.getBoundingClientRect().bottom <= topoDaBarra).length, barra?.y ?? 0);
    expect(naTela).toBeGreaterThanOrEqual(6);
  });

  await test.step("no fim da lista, o último resultado fica acima do campo, que não saiu do lugar", async () => {
    const aparelho = page.locator(".aparelho");
    const antes = await aparelho.boundingBox();
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const ultimo = await lista.getByRole("listitem").last().boundingBox();
    const depois = await aparelho.boundingBox();
    expect(depois).toEqual(antes);
    expect(ultimo!.y + ultimo!.height).toBeLessThanOrEqual(depois!.y);
  });

  await test.step("em 320 px, os cinco filtros numa fileira, com 44 px, e nada rola para o lado", async () => {
    await page.setViewportSize({ width: 320, height: 640 });
    const filtros = await page
      .getByRole("group", { name: "Filtrar por mídia" })
      .getByRole("button")
      .evaluateAll((botoes) => botoes.map((botao) => botao.getBoundingClientRect()).map(({ top, width, height }) => ({ top, cabe: width >= 44 && height >= 44 })));
    expect(new Set(filtros.map(({ top }) => top)).size).toBe(1);
    expect(filtros.map(({ cabe }) => cabe)).toEqual([true, true, true, true, true]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  });
});

// Pedido do Renato em 24/12/2026: até aqui, só o "+" e a seta respondiam bem ao dedo.
test("busca: no celular, o cartão inteiro abre a página da mídia, e a volta devolve a lista", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  const noBacklog: Record<string, string> = {};
  await simularABusca(page, noBacklog);
  await page.goto("/busca");
  await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
  const lista = page.getByRole("list", { name: "Fitas encontradas" });
  const series = page.getByRole("button", { name: "Séries: 1 resultado" });
  const cartao = lista.getByRole("listitem");
  const voltar = page.getByRole("link", { name: "Busca", exact: true }).filter({ visible: true });
  /** Toca no cartão a poucos pixels da borda, longe da capa, do texto e dos botões. */
  const tocarNaBorda = async () => {
    const { height } = await medir(cartao);
    await cartao.click({ position: { x: 120, y: height - 5 } });
  };

  await test.step("tocar na borda do cartão abre a página, com a barra e a volta", async () => {
    await series.click();
    await expect(cartao).toHaveCount(1);
    await tocarNaBorda();
    await expect(page).toHaveURL(/\/busca\/tmdb-serie-90228$/);
    await expect(page.getByRole("heading", { level: 1, name: "Duna: A Profecia" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Principal" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Fechar a Busca" })).toHaveCount(0);
  });

  await test.step("a página cabe na tela e não tem problemas de acessibilidade", async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
    await esperarAsCapasEntrarem(page);
    const analise = await new AxeBuilder({ page }).analyze();
    expect(analise.violations).toEqual([]);
  });

  await test.step("a volta devolve o termo, o filtro e o foco", async () => {
    await voltar.click();
    await expect(page).toHaveURL(/\/busca$/);
    await expect(series).toHaveAttribute("aria-pressed", "true");
    await expect(cartao.getByRole("link", { name: /^Duna: A Profecia/ })).toBeFocused();
  });

  await test.step("adicionar por ela leva à ficha, e a volta ainda é a mesma busca, com o selo", async () => {
    await tocarNaBorda();
    noBacklog["tmdb-serie-90228"] = "quero";
    await page.getByRole("button", { name: "Adicionar ao backlog" }).click();
    await expect(page).toHaveURL(/\/backlog\/tmdb-serie-90228\?de=busca$/);
    await voltar.click();
    await expect(series).toHaveAttribute("aria-pressed", "true");
    await expect(cartao.getByRole("link", { name: /^Duna: A Profecia/ })).toHaveAttribute("href", "/backlog/tmdb-serie-90228?de=busca");
  });

  await test.step("o + continua a só adicionar", async () => {
    await page.getByRole("button", { name: "Filmes: 1 resultado" }).click();
    await esperarGravar(page, () => cartao.getByRole("button", { name: "Adicionar Duna (filme) ao backlog" }).click());
    await expect(page).toHaveURL(/\/busca$/);
  });
});

test("busca: no computador, a página com a prévia, do campo à ficha e de volta", async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await criarContaConfirmada(page);
  const noBacklog: Record<string, string> = {};
  await simularABusca(page, noBacklog);
  await page.goto("/quests");
  const campo = page.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" });
  const lista = page.getByRole("list", { name: "Fitas encontradas" });
  const previa = page.getByRole("region", { name: "Prévia" });
  const oitavo = lista.getByRole("button", { name: "Filme 8, filme, sem nota: ver na prévia" });

  await test.step("digitar no campo abre a página, com o foco nele", async () => {
    await campo.pressSequentially("filmes", { delay: 60 });
    await expect(page).toHaveURL(/\/busca$/);
    await expect(lista.getByRole("listitem")).toHaveCount(14);
    await expect(campo).toBeFocused();
    await expect(previa.getByRole("heading", { name: "Filme 1", exact: true })).toBeVisible();
  });

  await test.step("as setas andam pela lista e levam a prévia, e o Tab vai para ela", async () => {
    for (let vez = 0; vez < 8; vez++) await page.keyboard.press("ArrowDown");
    await expect(oitavo).toBeFocused();
    // A linha tem o "Adicionar" e a seta de escolher o status antes da prévia.
    for (let vez = 0; vez < 3; vez++) await page.keyboard.press("Tab");
    await expect(previa.getByRole("button", { name: "Adicionar ao backlog" })).toBeFocused();
    await expect(previa.getByRole("heading", { name: "Filme 8" })).toBeVisible();
  });

  await test.step("sem problemas de acessibilidade", async () => {
    await esperarAsCapasEntrarem(page);
    await esperarOEfeitoDaFita(page);
    const analise = await new AxeBuilder({ page }).analyze();
    expect(analise.violations).toEqual([]);
  });

  await test.step("adicionar pela prévia, abrir a ficha e voltar à mesma posição", async () => {
    await esperarGravar(page, () => page.keyboard.press("Enter"));
    noBacklog["tmdb-filme-8"] = "quero";
    await expect(previa.getByRole("link", { name: "Abrir ficha" })).toBeFocused();
    // No meio da lista: no fim da página, a densidade do celular arredonda a posição em 2 px.
    const antes = 500;
    await page.evaluate((y) => window.scrollTo(0, y), antes);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(antes);
    await page.keyboard.press("Enter");
    await page.getByRole("link", { name: "Busca", exact: true }).click();
    await expect(page).toHaveURL(/\/busca$/);
    await expect(lista.getByRole("link", { name: "Filme 8, filme, no backlog · Quero: abrir a ficha" })).toBeFocused();
    await expect(campo).toHaveValue("filmes");
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(antes);
  });

  await test.step("mudar a largura da janela não perde a busca", async () => {
    await page.setViewportSize(CELULAR);
    await expect(page.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" })).toHaveValue("filmes");
    await page.setViewportSize(COMPUTADOR);
    await expect(campo).toHaveValue("filmes");
  });

  await test.step("o Esc volta da lista para o campo e fecha a Busca, na tela de onde ela abriu", async () => {
    await campo.press("ArrowDown");
    await page.keyboard.press("Escape");
    await expect(campo).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/\/quests$/);
    await expect(campo).toHaveValue("");
  });
});

// O fluxo da Sprint 2: buscar, adicionar e ver no Backlog. A busca é simulada, mas o
// adicionar grava de verdade no Supabase local, passando pelo RLS (QL-03).
for (const [tela, tamanho] of [
  ["celular", CELULAR],
  ["computador", COMPUTADOR],
] as const) {
  test(`buscar, adicionar e ver no Backlog, no ${tela}`, { tag: tela === "celular" ? "@celular" : [] }, async ({ page }) => {
    await page.setViewportSize(tamanho);
    await criarContaConfirmada(page);
    await simularABusca(page);

    await test.step("o Backlog começa vazio", async () => {
      await page.goto("/backlog");
      await expect(page.getByText("Prateleira vazia")).toBeVisible();
    });

    await test.step("buscar e adicionar o filme Duna", async () => {
      await page.goto("/busca");
      if (tela === "celular") {
        await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
        await esperarGravar(page, () => page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: "Adicionar Duna (filme) ao backlog" }).click());
      } else {
        await page.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" }).fill("duna");
        await esperarGravar(page, () => page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: "Adicionar Duna (filme) ao backlog" }).click());
      }
      await expect(page.getByText("Duna entrou no backlog como Quero.").first()).toBeVisible();
      if (tela === "celular") {
        // Bug visto em 15/12/2026: com o campo em cima das fitas, a barra cobria metade do aviso.
        const aviso = await medir(page.locator(".aviso-do-backlog"));
        const barra = await medir(page.getByRole("navigation", { name: "Principal" }).locator(".aparelho"));
        expect(aviso.y + aviso.height).toBeLessThanOrEqual(barra.y);
      }
      await expect(page.getByRole("link", { name: "Duna, filme, 2021, no backlog · Quero: abrir a ficha" })).toBeVisible();
    });

    await test.step("o filme aparece no Backlog em Na lista", async () => {
      await page.getByRole("link", { name: "Ver o backlog" }).first().click();
      await expect(page).toHaveURL(/\/backlog$/);
      const lista = page.getByRole("list", { name: "Seu backlog" });
      await expect(lista.getByRole("listitem")).toHaveCount(1);
      await expect(lista.getByText("Duna, filme, 2021, Na lista")).toBeAttached();
    });

    // "O Backlog em cada tela" (docs/features/ql-03-adicionar.feature): a posição de cada parte.
    await test.step(tela === "celular" ? "no celular, uma linha com o texto à direita da capa" : "no computador, a capa com o texto embaixo", async () => {
      const item = page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem").first();
      await esperarAsCapasEntrarem(page);
      const [capa, status, titulo, data, coracao, alvo] = await Promise.all(
        [".capa-vhs", ".item-do-backlog-status", ".item-do-backlog-titulo", ".item-do-backlog-data", ".coracao svg", ".coracao"].map((parte) =>
          medir(item.locator(parte)),
        ),
      );
      // A mesma ordem nas duas telas (15/12/2026): o status, o título e a data, na mesma margem.
      expect(titulo.y).toBeGreaterThanOrEqual(status.y + status.height);
      expect(data.y).toBeGreaterThanOrEqual(titulo.y + titulo.height);
      expect(Math.abs(status.x - titulo.x)).toBeLessThanOrEqual(1);
      // O coração fica na linha do status, fora da capa, com 44 px para tocar.
      expect(Math.abs(coracao.y + coracao.height / 2 - (status.y + status.height / 2))).toBeLessThanOrEqual(2);
      expect(alvo.width).toBeGreaterThanOrEqual(44);
      expect(alvo.height).toBeGreaterThanOrEqual(44);
      // O símbolo da mídia num tamanho que dá para reconhecer (04/12/2026).
      expect((await medir(item.locator(".item-do-backlog-status svg"))).width).toBe(16);
      if (tela === "celular") {
        expect(capa.width).toBeGreaterThan(70);
        expect(status.x).toBeGreaterThanOrEqual(capa.x + capa.width);
      } else {
        expect(capa.width).toBeGreaterThan(100);
        expect(status.y).toBeGreaterThanOrEqual(capa.y + capa.height);
        expect(coracao.y).toBeGreaterThanOrEqual(capa.y + capa.height);
      }
    });

    // "A capa responde ao toque no celular": encostar sobe e inclina a capa; soltar a devolve.
    // No computador, o mesmo acontece com o mouse em cima.
    // Desde a QL-04 o card abre a página do item, então o dedo sai da capa antes de soltar,
    // como quem desiste do toque: assim nada abre, e dá para ver a capa voltar.
    await test.step(tela === "celular" ? "a capa sobe e inclina com o dedo" : "a capa sobe e inclina com o mouse", async () => {
      const item = page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem").first();
      const arte = item.locator(".capa-vhs");
      const posicao = () =>
        arte.evaluate((elemento) => {
          const matriz = new DOMMatrix(getComputedStyle(elemento).transform);
          return { sobe: Math.round(matriz.m42), inclina: matriz.m12 < 0 };
        });
      const caixa = await arte.boundingBox();
      if (!caixa) throw new Error("a capa não apareceu");
      await page.mouse.move(caixa.x + caixa.width / 2, caixa.y + caixa.height / 2);
      if (tela === "celular") await page.mouse.down();
      await expect.poll(posicao).toEqual({ sobe: -3, inclina: true });
      await page.mouse.move(0, 0);
      if (tela === "celular") await page.mouse.up();
      await expect.poll(posicao).toEqual({ sobe: 0, inclina: false });
      await expect(page).toHaveURL(/\/backlog$/);
    });

    await test.step("o Backlog sem problemas de acessibilidade", async () => {
      await esperarAsCapasEntrarem(page);
      await esperarOEfeitoDaFita(page);
      const analise = await new AxeBuilder({ page }).analyze();
      expect(analise.violations).toEqual([]);
    });
  });
}

// O aviso e o selo aparecem antes de o servidor gravar. Quem toca em "Ver o backlog" logo
// depois encontrava o Backlog sem o item. Aqui o servidor demora de propósito, para a corrida
// acontecer sempre: o link espera a gravação voltar antes de ir.
test("ver o backlog logo depois de adicionar mostra o item", async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  await simularABusca(page);
  await page.route("**/busca", async (rota) => {
    if (rota.request().method() === "POST" && "next-action" in rota.request().headers()) {
      await new Promise((pronto) => setTimeout(pronto, 1500));
    }
    await rota.fallback();
  });

  await page.goto("/busca");
  await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
  await page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: "Adicionar Duna (filme) ao backlog" }).click();
  await page.getByRole("link", { name: "Ver o backlog" }).first().click();

  await expect(page).toHaveURL(/\/backlog$/);
  await expect(page.getByRole("list", { name: "Seu backlog" }).getByText("Duna, filme, 2021, Na lista")).toBeAttached();
});

// A Open Library nem sempre tem a edição brasileira (QL-02, "sem nenhum livro, a busca sugere o
// título original ou o autor"): "A Memory Called Empire" só tem as edições em inglês.
test("busca: o livro em português mostra o título original na prévia e na ficha", async ({ page }) => {
  await page.setViewportSize(COMPUTADOR);
  await criarContaConfirmada(page);
  const livro = { ...resultado("ol-OL8479867W", "livro", "O nome do vento", { autoria: "Patrick Rothfuss", ano: 2007 }), tituloOriginal: "The Name of the Wind" };
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: [livro], foraDoAr: [], noBacklog: {} } }));
  await page.goto("/busca");
  await page.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" }).fill("o nome do vento");
  const previa = page.getByRole("region", { name: "Prévia" });
  const original = page.getByText("Título original: The Name of the Wind");

  await test.step("na prévia, abaixo do autor, e não na lista", async () => {
    await expect(previa.getByRole("heading", { name: "O nome do vento" })).toBeVisible();
    await expect(previa.getByText("Título original: The Name of the Wind")).toBeVisible();
    await expect(page.getByRole("list", { name: "Fitas encontradas" })).not.toContainText("The Name of the Wind");
  });

  await test.step("na ficha, depois de adicionar, também no celular", async () => {
    await esperarGravar(page, () => previa.getByRole("button", { name: "Adicionar ao backlog" }).click());
    await page.goto("/backlog/ol-OL8479867W");
    await expect(page.getByRole("heading", { name: "O nome do vento", level: 1 })).toBeVisible();
    await expect(original).toBeVisible();
    await page.setViewportSize(CELULAR);
    await expect(original).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});

test("busca: sem nenhum livro, a dica leva ao título original ou ao autor", async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  await page.route("**/api/busca?**", async (rota) => {
    const termo = new URL(rota.request().url()).searchParams.get("q") ?? "";
    const resultados =
      termo === "Arkady Martine"
        ? [resultado("ol-OL20157046W", "livro", "A Memory Called Empire", { autoria: "Arkady Martine", ano: 2019 })]
        : [resultado("tmdb-filme-1", "filme", "Império")];
    await rota.fulfill({ json: { resultados, foraDoAr: [] } });
  });
  await page.goto("/busca");
  const campo = page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });
  const dica = page.getByText("Não achou o livro? Busque pelo título original ou pelo nome do autor.");

  await test.step("o título em português não acha o livro, e a dica aparece", async () => {
    await campo.fill("uma memória chamada império");
    await expect(page.getByRole("button", { name: "Adicionar Império (filme) ao backlog" })).toBeVisible();
    await expect(dica).toBeVisible();
  });

  await test.step("o nome da autora acha o livro, e a dica some", async () => {
    await campo.fill("Arkady Martine");
    await expect(page.getByRole("button", { name: "Adicionar A Memory Called Empire (livro) ao backlog" })).toBeVisible();
    await expect(dica).toHaveCount(0);
  });
});
