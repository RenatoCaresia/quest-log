import { expect, type Page } from "@playwright/test";
import { criarContaConfirmada } from "./conta";

const DUNA = { id: "ol-OL893415W", midia: "livro", titulo: "Duna", tituloOriginal: null, ano: 1965, autoria: "Frank Herbert", capa: null, nota: null };

/**
 * Uma conta nova com o livro "Duna" no backlog, adicionado pelo primeiro acesso, que tem o
 * campo de busca à vista no celular e no computador. A busca é simulada; o adicionar grava
 * de verdade no Supabase local.
 */
export async function contaComDuna(page: Page) {
  await criarContaConfirmada(page, undefined, { primeiroAcesso: "ficar" });
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: [DUNA], foraDoAr: [] } }));
  await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
  await page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: "Adicionar Duna (livro) ao backlog" }).click();
  await expect(page.getByText("1 de 3 · faltam 2")).toBeVisible();
}

const HADES = { id: "igdb-113112", midia: "jogo", titulo: "Hades", tituloOriginal: null, ano: 2020, autoria: "Supergiant Games", capa: null, nota: null };

/**
 * Uma conta nova com "Duna" (livro) e "Hades" (jogo) no backlog, para os filtros (QL-04).
 * A busca simulada responde pelo termo; o adicionar grava de verdade no Supabase local.
 */
export async function contaComDunaEHades(page: Page) {
  await criarContaConfirmada(page, undefined, { primeiroAcesso: "ficar" });
  await page.route("**/api/busca?**", (rota) => {
    const termo = new URL(rota.request().url()).searchParams.get("q") ?? "";
    const resultado = termo.includes("hades") ? HADES : DUNA;
    return rota.fulfill({ json: { resultados: [resultado], foraDoAr: [] } });
  });
  const campo = page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });
  const fitas = page.getByRole("list", { name: "Fitas encontradas" });
  await campo.fill("duna");
  await fitas.getByRole("button", { name: "Adicionar Duna (livro) ao backlog" }).click();
  await expect(page.getByText("1 de 3 · faltam 2")).toBeVisible();
  await campo.fill("hades");
  await fitas.getByRole("button", { name: "Adicionar Hades (jogo) ao backlog" }).click();
  await expect(page.getByText("2 de 3 · faltam 1")).toBeVisible();
}

/** Abre a lista de status da página do item e escolhe uma opção. */
export async function mudarStatusPara(page: Page, opcao: string) {
  await page.getByRole("button", { name: "Mudar status" }).click();
  await page.getByRole("list", { name: "Mudar para" }).getByRole("button", { name: opcao }).click();
}
