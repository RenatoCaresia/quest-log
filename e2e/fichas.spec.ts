import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { contaComOsItens, esperarGravar, esperarOEfeitoDaFita, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";

const filme: ItemDaBuscaFalsa = { id: "tmdb-filme-603", titulo: "Matrix", midia: "filme", ano: 1999, autoria: null, tituloOriginal: null, capa: null, nota: null };
const jogo: ItemDaBuscaFalsa = { ...filme, id: "igdb-113112", midia: "jogo", titulo: "Hades" };
const livro: ItemDaBuscaFalsa = { ...filme, id: "ol-OL893414W", midia: "livro", titulo: "Duna" };
const serie: ItemDaBuscaFalsa = { ...filme, id: "tmdb-serie-90228", midia: "serie", titulo: "A Profecia" };

async function abrir(page: Page, item: ItemDaBuscaFalsa, status: string) {
  await page.goto("/backlog/" + item.id);
  await esperarGravar(page, () => mudarStatusPara(page, status));
  await esperarOEfeitoDaFita(page);
}

async function registrarTela(page: Page, info: TestInfo, nome: string) {
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await info.attach(nome, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
}

test("fichas: diário local, histórico, edição e exclusão sem campanha no jogo", { tag: "@celular" }, async ({ page }, info) => {
  test.slow();
  await contaComOsItens(page, [filme, jogo]);
  const botao = (name: string) => page.getByRole("button", { name, exact: true });
  await abrir(page, filme, "Assistindo");
  await botao("Editar").click();
  await page.getByLabel("Onde assisti").selectOption({ label: "Cinema" });
  // A opção do select também contém "Cinema" até o evento close desmontar a janela.
  const fechar = async (nome: string) => {
    await botao(nome).click();
    await expect(page.locator("dialog.janela-de-criar")).toHaveCount(0);
  };
  await fechar("Salvar alterações");
  await expect(page.getByRole("article").getByRole("strong").filter({ hasText: /^Cinema$/ })).toBeVisible();
  await registrarTela(page, info, "filme");

  await abrir(page, jogo, "Jogando");
  const ficha = page.getByRole("article");
  await expect(ficha).not.toContainText(/Minha campanha|Horas jogadas|Onde parei|Dificuldade/);
  await expect(botao("Editar")).toHaveCount(0);
  await botao("Novo registro").click();
  await expect(page.getByLabel("Contexto (opcional)")).toHaveValue("");
  await page.getByLabel("O que quer guardar?").fill("Uma lembrança de Hades");
  await fechar("Guardar registro");
  await page.reload();
  await expect(ficha.getByText("Uma lembrança de Hades")).toBeVisible();
  await registrarTela(page, info, "jogo");
  await botao("Histórico").click();
  await expect(ficha.getByText("Memória guardada")).toBeVisible();
  await page.goto("/backlog/" + filme.id);
  await expect(ficha.getByText("Cinema", { exact: true })).toBeVisible();
  await expect(ficha).not.toContainText("Uma lembrança de Hades");
  await page.goto("/backlog/" + jogo.id);
  await botao("Editar").click();
  await page.getByLabel("O que quer guardar?").fill("Outra lembrança");
  await fechar("Guardar registro");
  await expect(ficha.getByText("Outra lembrança")).toBeVisible();
  await botao("Excluir").click();
  await fechar("Cancelar");
  await expect(ficha.getByText("Outra lembrança")).toBeVisible();
  await botao("Excluir").click();
  await fechar("Excluir registro");
  await expect(ficha.getByText("Outra lembrança")).toHaveCount(0);
});

test("fichas: temporadas e ritmo de leitura acompanham o progresso salvo", { tag: "@celular" }, async ({ page }, info) => {
  test.slow();
  await contaComOsItens(page, [serie, livro]);
  await abrir(page, serie, "Assistindo");
  await esperarGravar(page, () => page.getByRole("button", { name: "Marcar T1 E1 como visto" }).click());
  await page.getByRole("button", { name: "Progresso por temporada" }).click();
  await expect(page.getByText("1 de 6", { exact: true })).toBeVisible();
  await registrarTela(page, info, "serie");
  await abrir(page, livro, "Lendo");
  await page.getByLabel("Em que página você está?").fill("100");
  await esperarGravar(page, () => page.getByRole("button", { name: "Salvar página 100" }).click());
  await expect(page.getByText(/505 páginas restantes/)).toBeVisible();
  await expect(page.getByText(/pág\.\/dia/)).toBeVisible();
  await registrarTela(page, info, "livro");
  await page.getByRole("button", { name: "Novo registro" }).click();
  await expect(page.getByLabel("Página ou capítulo")).toHaveValue("Página 100 de 605");
});
