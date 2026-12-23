import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarGravar, esperarOEfeitoDaFita, esperarOTitulo } from "./apoio/backlog";
import { fazerAmizade, porNoBacklog, type ObraDeTeste } from "./apoio/banco";
import { criarContaConfirmada } from "./apoio/conta";

// A compatibilidade com um amigo (QL-14): docs/features/ql-14-compatibilidade.feature, 23/12/2026.

/** Bruno dá sempre duas estrelas a menos: os gostos sobem e descem juntos. */
const DE_ANA = [10, 10, 9, 9, 8, 8, 7, 7, 6, 5];
const LONGO = "Um título bem comprido, para ver como ele quebra ao lado das duas notas";

type Avaliada = Omit<ObraDeTeste, "status" | "nota"> & { id: string; daAna: number; doBruno: number };
const EM_COMUM: Avaliada[] = [
  ...DE_ANA.map((nota, i) => ({ id: `tmdb-filme-99140${i}`, midia: "filme" as const, titulo: i ? `Filme ${i}` : LONGO, daAna: nota, doBruno: nota - 4 })),
  ...DE_ANA.slice(0, 9).map((nota, i) => ({ id: `igdb-99140${i}`, midia: "jogo" as const, titulo: `Jogo ${i + 1}`, daAna: nota, doBruno: nota })),
  ...[4, 3].map((nota, i) => ({ id: `ol-OL99140${i}W`, midia: "livro" as const, titulo: `Livro ${i + 1}`, daAna: nota, doBruno: nota })),
];
const avaliadas = (de: "daAna" | "doBruno"): ObraDeTeste[] =>
  EM_COMUM.map(({ id, midia, titulo, ...notas }) => ({ id, midia, titulo, status: "concluido", nota: notas[de] }));

async function abrirACompatibilidade(page: Page) {
  await page.goto("/inicio/amigos");
  await page.getByRole("button", { name: "Adicionar amigos" }).first().click();
  const pessoas = page.getByRole("dialog", { name: "Adicionar amigos" });
  await pessoas.getByRole("button", { name: /^Amigos/ }).click();
  await pessoas.getByRole("button", { name: "Ver Bruno" }).click();
  await page.getByRole("dialog", { name: "Amizade" }).getByRole("button", { name: "Ver perfil" }).click();
  const cartao = page.getByRole("dialog", { name: "Bruno", exact: true });
  await expect(cartao.getByRole("region", { name: "Prévia do cartão" })).toBeVisible();
  // A medida só vale depois de a janela terminar de subir.
  await cartao.evaluate((janela) => Promise.all(janela.getAnimations().map((animacao) => animacao.finished)));
  const antes = await cartao.boundingBox();
  await cartao.getByRole("button", { name: "Compatibilidade" }).click();
  return { cartao, antes };
}

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
  // Nem a página nem a janela passam da largura da tela.
  expect(await page.evaluate(() => [document.documentElement, document.querySelector("dialog[open]")!].map((e) => e.scrollWidth - e.clientWidth))).toEqual([0, 0]);
}

test("compatibilidade: a geral, as mídias e as notas lado a lado, até o amigo esconder as dele", { tag: "@celular" }, async ({ page, browser }) => {
  test.slow();
  const outra = await browser.newContext();
  try {
    // Arrange: 21 títulos em comum, e um que só o Bruno avaliou.
    const doBruno = await outra.newPage();
    const [ana, bruno] = [await criarContaConfirmada(page), await criarContaConfirmada(doBruno)];
    porNoBacklog(ana, avaliadas("daAna"));
    porNoBacklog(bruno, [...avaliadas("doBruno"), { titulo: "Só do Bruno", midia: "serie", status: "concluido", nota: 10 }]);
    fazerAmizade({ email: ana, nome: "Ana" }, { email: bruno, nome: "Bruno" });

    await test.step("a geral, as quatro mídias e os 20 primeiros", async () => {
      const { cartao, antes } = await abrirACompatibilidade(page);
      await expect(cartao.getByText(/^Vocês combinam \d+%$/)).toBeVisible();
      await expect(cartao.getByText("21 títulos em comum", { exact: true })).toBeVisible();
      await expect(cartao.getByText("Notas parecidas em 11 de 21")).toBeVisible();
      await expect(cartao.getByRole("list", { name: "Em cada mídia" }).getByRole("listitem")).toHaveText([
        "Filmes 10 em comum 100%", "Séries Nenhum em comum ainda", "Jogos 9 de 10 para calcular", "Livros 2 de 10 para calcular",
      ]);
      // Trocar de aba não move a janela.
      expect(await cartao.boundingBox()).toEqual(antes);
      await expect(cartao.getByRole("definition")).toHaveCount(40);
      await expect(cartao.getByText("Só do Bruno")).toHaveCount(0);
      await semViolacoes(page);
      await cartao.getByRole("button", { name: "Ver mais" }).click();
      await expect(cartao.getByRole("definition")).toHaveCount(42);
      // O 21º: soma o mesmo que o Livro 2, mas com as notas mais distantes.
      await expect(cartao.getByRole("link", { name: "Abrir Filme 9" })).toBeFocused();
    });

    await test.step("Filmes filtra a lista, e o título abre a minha ficha", async () => {
      const cartao = page.getByRole("dialog", { name: "Bruno", exact: true });
      await cartao.getByRole("button", { name: /^Filmes/ }).click();
      await expect(cartao.getByRole("heading", { name: "Filmes em comum · 10" })).toBeVisible();
      await semViolacoes(page);
      const titulo = cartao.getByRole("listitem").filter({ hasText: LONGO });
      await expect(titulo.getByRole("definition")).toHaveText([/5 estrelas/, /3 estrelas/]);
      await titulo.getByRole("link", { name: LONGO, exact: true }).click();
      await expect(page).toHaveURL(/\/backlog\/tmdb-filme-991400\?de=amigos$/);
      await expect(page.getByRole("heading", { level: 1, name: LONGO })).toBeVisible();
    });

    await test.step("o Bruno esconde as notas, e a Ana não compara mais", async () => {
      await doBruno.goto("/inicio/amigos?janela=privacidade");
      const notas = doBruno.getByRole("dialog", { name: "Privacidade" }).getByRole("checkbox", { name: "Notas" });
      await expect(notas).toHaveAccessibleDescription("Também entram na Compatibilidade.");
      await esperarGravar(doBruno, () => notas.click());
      await expect(notas).not.toBeChecked();
      const { cartao } = await abrirACompatibilidade(page);
      await expect(cartao.getByText("Não dá para comparar com Bruno agora")).toBeVisible();
      await expect(cartao.getByText(/em comum|Filme 1/)).toHaveCount(0);
      await semViolacoes(page);
    });
  } finally {
    await outra.close();
  }
});
