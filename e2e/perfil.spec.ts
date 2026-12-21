import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, contaComOsItens, esperarGravar, esperarOEfeitoDaFita, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// Os números do Perfil (QL-08): docs/features/ql-08-inicio-e-perfil.feature.

/** Um livro que, na Open Library de mentira, tem 605 páginas. */
const DUNA: ItemDaBuscaFalsa = { id: "ol-OL893414W", midia: "livro", titulo: "Duna", tituloOriginal: null, ano: 1965, autoria: "Frank Herbert", capa: null, nota: null };

/** O ano de hoje em São Paulo, o fuso das contas de teste. */
const ANO = Number(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo", year: "numeric" }).format(new Date()));

const numeros = (page: Page) => page.getByRole("region", { name: "Seus números" });
/** O cartão de uma mídia, pela frase que o leitor de tela ouve. */
const midia = (page: Page, nome: string) => numeros(page).getByRole("listitem").filter({ hasText: new RegExp(`^${nome}:`) });
/** A lista dos status, embaixo do "Por status". */
const status = (page: Page) => numeros(page).getByRole("list").nth(1);
/** O cartão das páginas lidas ou dos episódios vistos. */
const progresso = (page: Page, nome: string) => numeros(page).getByRole("listitem").filter({ hasText: nome });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}

test("perfil: a conta vazia mostra o nível 1, tudo zerado e sem nota, e nada de conquistas", async ({ page }) => {
  await criarContaConfirmada(page);
  await page.goto("/perfil");

  await expect(page.getByRole("region", { name: "Cartão de identidade" })).toContainText("Nível 1, Aprendiz, 0 XP no total");
  for (const nome of ["Filmes", "Séries", "Livros", "Jogos"]) {
    await expect(midia(page, nome).locator(".sr-only")).toHaveText(`${nome}: 0 no backlog, 0 concluídos, 0 em ${ANO}, sem nota`);
  }
  await expect(status(page).getByRole("listitem")).toHaveText(["0 Quero", "0 Em andamento", "0 Pausado", "0 Abandonado", "0 Concluído"]);
  await expect(progresso(page, "páginas lidas")).toHaveText(`0páginas lidas0 em ${ANO}`);
  await expect(progresso(page, "episódios vistos")).toHaveText(`0episódios vistos0 em ${ANO}`);
  // Antes da primeira descoberta, nada conta que elas existem (docs/features/ql-06-conquistas.feature).
  await expect(page.locator("main")).not.toContainText(/conquista/i);
  await semViolacoes(page);
});

test("perfil: o livro lido até a página 120, concluído e com nota 4, aparece nos números", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [DUNA]);
  await page.goto(`/backlog/${DUNA.id}`);

  await test.step("ler até a página 120, concluir e dar 4 estrelas", async () => {
    await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));
    const caixa = page.getByRole("region", { name: "Progresso" });
    await caixa.getByLabel("Em que página você está?", { exact: true }).fill("120");
    await esperarGravar(page, () => caixa.getByRole("button", { name: "Salvar página" }).click());
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como lido"));
    await esperarGravar(page, () => page.getByRole("group", { name: "Sua nota" }).getByRole("radio", { name: "4 estrelas", exact: true }).check());
  });

  await test.step("o Perfil mostra o livro, a nota, o status e as páginas", async () => {
    await page.goto("/perfil");
    await expect(midia(page, "Livros").locator(".sr-only")).toHaveText(`Livros: 1 no backlog, 1 concluído, 1 em ${ANO}, nota 4,0`);
    await expect(midia(page, "Filmes").locator(".sr-only")).toHaveText(`Filmes: 0 no backlog, 0 concluídos, 0 em ${ANO}, sem nota`);
    await expect(status(page).getByRole("listitem")).toHaveText(["0 Quero", "0 Em andamento", "0 Pausado", "0 Abandonado", "1 Concluído"]);
    await expect(progresso(page, "páginas lidas")).toHaveText(`120páginas lidas120 em ${ANO}`);
    await semViolacoes(page);
  });
});
