import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarGravar } from "./apoio/backlog";
import { criarContaConfirmada, emailNovo, preencherEEnviar, sair } from "./apoio/conta";

// O primeiro acesso (S2-01): docs/features/ql-01-conta.feature, regra "o primeiro acesso
// pede 3 itens antes do Início, e dá para pular". A busca é simulada, como em busca.spec.ts;
// o adicionar grava de verdade no Supabase local.

function resultado(id: string, midia: string, titulo: string, ano: number) {
  return { id, midia, titulo, tituloOriginal: null, ano, autoria: null, capa: null, nota: null };
}

// Os ids no formato que a busca dá a cada fonte: o banco só aceita esses (QL-03).
const DUNA = [
  resultado("tmdb-filme-438631", "filme", "Duna", 2021),
  resultado("tmdb-serie-90228", "serie", "Duna: A Profecia", 2024),
  resultado("ol-OL893415W", "livro", "Duna", 1965),
];

async function simularABusca(page: Page) {
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: DUNA, foraDoAr: [] } }));
}

async function adicionar(page: Page, nome: string) {
  const campo = page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });
  if ((await campo.inputValue()) !== "duna") await campo.fill("duna");
  await page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: `Adicionar ${nome} ao backlog` }).click();
}

const REGRAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function violacoes(page: Page) {
  // As capas entram com uma animação curta: o axe mediria o contraste no meio dela.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animacao) => animacao.effect?.getComputedTiming().iterations !== Infinity)
        .map((animacao) => animacao.finished.catch(() => undefined)),
    ),
  );
  const resultado = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
  return resultado.violations.map((violacao) => ({ regra: violacao.id, onde: violacao.nodes.map((no) => no.target.join(" ")) }));
}

test("primeiro acesso: adicionar 2, sair, voltar e completar os 3 até o Início", async ({ page }) => {
  const email = await criarContaConfirmada(page, emailNovo(), { primeiroAcesso: "ficar" });
  await simularABusca(page);
  const vagas = page.getByRole("list", { name: "Seus 3 primeiros itens" }).getByRole("listitem");

  await test.step("sem nenhum item, faltam 3", async () => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("O que você quer ver, jogar ou ler?");
    await expect(page.getByText("0 de 3 · faltam 3")).toBeVisible();
    await expect(vagas).toHaveText([/1º item/, /2º item/, /3º item/]);
  });

  await test.step("só o caminho para o Início desvia: o Backlog abre direto", async () => {
    await page.goto("/backlog");
    await expect(page).toHaveURL(/\/backlog$/);
    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/primeiro-acesso$/);
  });

  await test.step("adicionar 2 títulos: falta 1", async () => {
    await adicionar(page, "Duna (filme)");
    await expect(page.getByText("1 de 3 · faltam 2")).toBeVisible();
    await adicionar(page, "Duna: A Profecia (série)");
    await expect(page.getByText("2 de 3 · falta 1")).toBeVisible();
    await expect(page.getByRole("button", { name: "Agora não" })).toBeVisible();
    expect(await violacoes(page)).toEqual([]);
  });

  await test.step("sair no meio e entrar de novo: volta ao primeiro acesso, faltando 1", async () => {
    await sair(page);
    await expect(page).toHaveURL(/\/entrar$/);
    await preencherEEnviar(page, email, "Entrar");
    await expect(page).toHaveURL(/\/primeiro-acesso$/);
    await expect(page.getByText("2 de 3 · falta 1")).toBeVisible();
    await expect(vagas).toHaveText([/Duna.*Filme/, /Duna: A Profecia.*Série/, /3º item/]);
  });

  await test.step("o terceiro: não falta nenhum e aparece o Ir para o Início", async () => {
    await adicionar(page, "Duna (livro)");
    await expect(page.getByText("Pronto! Não falta nenhum item.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Agora não" })).toHaveCount(0);
    // A pessoa não é levada sozinha: continua aqui até escolher.
    await expect(page).toHaveURL(/\/primeiro-acesso$/);
  });

  await test.step("Ir para o Início abre o Início, que não desvia mais", async () => {
    await page.getByRole("link", { name: "Ir para o Início" }).click();
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(page.getByRole("heading", { name: "Início", level: 1 })).toBeVisible();
    // As duas barras (a estante e a de fitas) estão na página, e o CSS esconde a da outra tela.
    // toHaveCount espera o CSS chegar: antes dele, as duas aparecem.
    await expect(page.getByRole("navigation", { name: "Principal" })).toHaveCount(1);
  });
});

test("primeiro acesso: o Agora não leva ao Início com o convite, e o pedido não volta", async ({ page }) => {
  // O ajudante escolhe "Agora não" no primeiro acesso e confere que chegou ao Início.
  const email = await criarContaConfirmada(page);

  await test.step("o Início convida a buscar o primeiro título", async () => {
    await expect(page.getByRole("heading", { name: "Sua estante está vazia" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Buscar meu primeiro título" })).toHaveAttribute("href", "/busca");
    expect(await violacoes(page)).toEqual([]);
  });

  await test.step("nas próximas entradas, direto para o Início", async () => {
    await sair(page);
    await expect(page).toHaveURL(/\/entrar$/);
    await preencherEEnviar(page, email, "Entrar");
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(page.getByRole("heading", { name: "Sua estante está vazia" })).toBeVisible();
  });
});

// Achado da revisão integrada de 08/12/2026: num notebook de 1366×768, o aviso de "entrou no
// backlog" ficava por cima do resultado seguinte. Como o aviso não some com o mouse em cima
// (WCAG 2.2.1), quem mirava o "Adicionar" parava sobre ele, e o clique nunca chegava ao botão.
test("primeiro acesso: num notebook, o aviso de adicionado não cobre o resultado seguinte", async ({ page }) => {
  test.skip(test.info().project.name === "celular", "a altura de um notebook só vale no computador");
  // Arrange
  await page.setViewportSize({ width: 1366, height: 768 });
  await criarContaConfirmada(page, emailNovo(), { primeiroAcesso: "ficar" });
  const witcher = resultado("igdb-1942", "jogo", "The Witcher 3: Wild Hunt", 2015);
  await page.route("**/api/busca?**", (rota) => {
    const termo = new URL(rota.request().url()).searchParams.get("q") ?? "";
    return rota.fulfill({ json: { resultados: termo.includes("witcher") ? [witcher] : [DUNA[2]], foraDoAr: [] } });
  });
  const campo = page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });
  await campo.fill("duna");
  await esperarGravar(page, () => page.getByRole("button", { name: "Adicionar Duna (livro) ao backlog" }).click());

  // Act
  await campo.fill("witcher");
  const fita = page.getByRole("list", { name: "Fitas encontradas" }).getByRole("listitem").filter({ hasText: "The Witcher 3" });
  await expect(fita.getByRole("button", { name: "Adicionar The Witcher 3: Wild Hunt (jogo) ao backlog" })).toBeVisible();

  // Assert
  const aviso = page.getByText("Duna entrou no backlog como Quero.");
  await expect(aviso).toBeVisible();
  const caixaDoAviso = (await page.locator(".aviso-do-backlog").boundingBox())!;
  const caixaDaFita = (await fita.boundingBox())!;
  const sobrepoe =
    caixaDoAviso.x < caixaDaFita.x + caixaDaFita.width &&
    caixaDaFita.x < caixaDoAviso.x + caixaDoAviso.width &&
    caixaDoAviso.y < caixaDaFita.y + caixaDaFita.height &&
    caixaDaFita.y < caixaDoAviso.y + caixaDoAviso.height;
  expect(sobrepoe, `o aviso (${JSON.stringify(caixaDoAviso)}) cobre a fita (${JSON.stringify(caixaDaFita)})`).toBe(false);
});
