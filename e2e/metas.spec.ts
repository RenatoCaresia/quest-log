import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  concluirPelaFicha,
  contaComOsItens,
  esperarGravar,
  esperarOEfeitoDaFita,
  esperarOTitulo,
  mudarStatusPara,
  type ItemDaBuscaFalsa,
} from "./apoio/backlog";

// As metas anuais (QL-07): docs/features/ql-07-quests-e-metas.feature. A busca é simulada; as
// metas e o XP gravam no Supabase local, e quem dá a recompensa é o banco.

const MATRIX: ItemDaBuscaFalsa = { id: "tmdb-filme-603", midia: "filme", titulo: "Matrix", tituloOriginal: null, ano: 1999, autoria: null, capa: null, nota: null };

// O ano de hoje no fuso do navegador, que é o que a conta guarda; em dezembro, a tela mostra
// também o seguinte.
const ANO = new Date().getFullYear();
const EM_DEZEMBRO = new Date().getMonth() === 11;
// "faltam 16 dias, até 31 de dezembro", ou "termina hoje, às 23:59" em 31 de dezembro.
const PRAZO = String.raw`(?:faltam? \d+ dias?, até 31 de dezembro|termina hoje, às 23:59)`;

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** Os lugares das metas de um ano. */
const metasDoAno = (page: Page, ano: number) => page.getByRole("region", { name: `Metas anuais · ${ano}` });

/** O cartão de uma meta, pelo título que o leitor de tela ouve. */
const cartao = (page: Page, titulo: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: titulo, level: 3, exact: true }) });

/** Abre o "Criar meta" de uma mídia no ano de hoje e digita a quantidade. */
async function montarMeta(page: Page, nome: string, quantidade: string) {
  await metasDoAno(page, ANO).getByRole("button", { name: `+ Criar meta de ${nome} de ${ANO}` }).click();
  const campo = page.getByLabel(`Quantidade de ${nome} em ${ANO}`);
  await expect(campo).toBeFocused();
  await campo.fill(quantidade);
}

test("completar uma meta dá a recompensa, no aviso e na tela, e desmarcar avisa antes", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [MATRIX]);
  await page.goto("/quests");

  await test.step("cada ano mostra os quatro lugares, com o Criar meta", async () => {
    await expect(metasDoAno(page, ANO).getByRole("button", { name: /^\+ Criar meta/ })).toHaveText([
      `+ Criar meta de filmes de ${ANO}`,
      `+ Criar meta de séries de ${ANO}`,
      `+ Criar meta de livros de ${ANO}`,
      `+ Criar meta de jogos de ${ANO}`,
    ]);
    await expect(metasDoAno(page, ANO + 1)).toHaveCount(EM_DEZEMBRO ? 1 : 0);
    await semViolacoes(page);
  });

  await test.step("a quantidade vai de 1 a 100", async () => {
    await montarMeta(page, "livros", "101");
    await page.getByRole("button", { name: "Criar meta", exact: true }).click();
    await expect(page.getByLabel(`Quantidade de livros em ${ANO}`)).toHaveAccessibleDescription("De 1 a 100 livros. A meta vai de 1 a 100.");
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(page.getByRole("button", { name: `+ Criar meta de livros de ${ANO}` })).toBeFocused();
  });

  await test.step("a nova meta mostra o título, até quando vai e a recompensa", async () => {
    await montarMeta(page, "filmes", "1");
    const resumo = metasDoAno(page, ANO).locator(".resumo-da-nova-quest");
    await expect(resumo).toContainText("Assistir 1 filme");
    await expect(resumo).toContainText("Vai até 31 de dezembro, às 23:59");
    await expect(resumo).toContainText("Recompensa: +250 XP");
    await expect(resumo).toContainText("Metade do XP dos itens pedidos: 1 × 500 ÷ 2.");
  });

  await test.step("criar põe a meta no lugar dos filmes, ativa", async () => {
    await esperarGravar(page, () => page.getByRole("button", { name: "Criar meta", exact: true }).click());
    const meta = cartao(page, "Assistir 1 filme");
    await expect(meta.locator(".sr-only").first()).toHaveText(new RegExp(`^ativa, 0 de 1, ${PRAZO}, recompensa de 250 XP$`));
    await expect(meta).toContainText("0 / 1");
    await expect(page.getByRole("heading", { name: `Metas anuais · ${ANO}` })).toBeFocused();
    await semViolacoes(page);
  });

  await test.step("concluir Matrix completa a meta, e a tela do ano comemora", async () => {
    await page.goto(`/backlog/${MATRIX.id}`);
    await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    const telinha = page.getByRole("dialog", { name: "Meta anual completada Assistir 1 filme" });
    await expect(telinha).toHaveAccessibleDescription("+500 XP, Meta completada: Assistir 1 filme, +250 XP");
    await esperarOEfeitoDaFita(page);
    await expect(telinha).toContainText(String(ANO));
    await expect(telinha).toContainText("500 do filme e 250 da meta. +750 XP no total");
    await expect(telinha.getByRole("button", { name: "Continuar" })).toBeInViewport({ ratio: 1 });
    await semViolacoes(page);
  });

  await test.step("em dezembro, o convite abre a janela da meta do ano seguinte", async () => {
    const convite = page.getByRole("link", { name: `Criar a meta de ${ANO + 1}` });
    await expect(convite).toHaveCount(EM_DEZEMBRO ? 1 : 0);
    if (!EM_DEZEMBRO) return;
    await convite.click();
    await expect(page.getByRole("dialog", { name: `Meta de filmes de ${ANO + 1}` })).toBeVisible();
    await page.goBack();
  });

  await test.step("desmarcar Matrix avisa que a meta também seria desfeita", async () => {
    await page.reload();
    await mudarStatusPara(page, "Desmarcar conclusão");
    const pergunta = page.getByRole("dialog", { name: "Desmarcar conclusão" });
    await expect(pergunta).toHaveAccessibleDescription('Desmarcar a conclusão tira 750 XP: 500 do filme e 250 da meta "Assistir 1 filme".');
    await pergunta.getByRole("button", { name: "Cancelar" }).click();
  });

  await test.step("na tela de Quests, a meta aparece completada, sem o Apagar", async () => {
    await page.goto("/quests");
    const meta = cartao(page, "Assistir 1 filme");
    await expect(meta.locator(".sr-only").first()).toHaveText(/^completada, 1 de 1, em \d{1,2}º? de [a-zç]+, 250 XP recebidos$/);
    await expect(meta).toContainText("+250 XP recebidos");
    await expect(meta.getByRole("button", { name: /Apagar/ })).toHaveCount(0);
    await semViolacoes(page);
  });
});

test("a meta precisa pedir mais do que já foi concluído no ano, e apagar libera o lugar", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [MATRIX]);
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
  await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
  await page.goto("/quests");

  await test.step("com Matrix concluído no ano, a meta de 1 filme não é criada", async () => {
    await expect(metasDoAno(page, ANO)).toContainText(`Você já assistiu 1 filme em ${ANO}. A meta vai de 2 a 100.`);
    await montarMeta(page, "filmes", "1");
    await page.getByRole("button", { name: "Criar meta", exact: true }).click();
    await expect(page.getByRole("alert").filter({ hasText: "pedir mais" })).toHaveText(`Você já assistiu 1 filme em ${ANO}: a meta precisa pedir mais.`);
  });

  await test.step("a de 2 filmes é criada, já com Matrix", async () => {
    await page.getByLabel(`Quantidade de filmes em ${ANO}`).fill("2");
    await esperarGravar(page, () => page.getByRole("button", { name: "Criar meta", exact: true }).click());
    await expect(cartao(page, "Assistir 2 filmes")).toContainText("1 / 2");
  });

  await test.step("a meta de livros mostra as páginas lidas no ano", async () => {
    await montarMeta(page, "livros", "3");
    await esperarGravar(page, () => page.getByRole("button", { name: "Criar meta", exact: true }).click());
    await expect(cartao(page, "Ler 3 livros")).toContainText("0 páginas lidas");
    await semViolacoes(page);
  });

  await test.step("apagar pergunta antes, tira a meta e devolve o Criar meta", async () => {
    const meta = cartao(page, "Assistir 2 filmes");
    await meta.getByRole("button", { name: "Apagar a meta Assistir 2 filmes" }).click();
    await expect(page.getByRole("heading", { name: "Apagar a meta Assistir 2 filmes?" })).toBeFocused();
    await esperarGravar(page, () => meta.getByRole("button", { name: "Apagar a meta", exact: true }).click());
    await expect(meta).toHaveCount(0);
    await expect(page.getByRole("heading", { name: `Metas anuais · ${ANO}` })).toBeFocused();
    await expect(page.getByRole("button", { name: `+ Criar meta de filmes de ${ANO}` })).toBeVisible();
    await semViolacoes(page);
  });
});
