import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, contaComOsItens, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";

// O Início (QL-08, versão B de 08/12/2026): docs/features/ql-08-inicio-e-perfil.feature. A busca
// é simulada; os números do progresso vêm das fontes falsas (e2e/apoio/fontes-falsas.mjs), e
// tudo grava no Supabase local.

/** Uma série com 2 temporadas, de 6 e 8 episódios. */
const PROFECIA: ItemDaBuscaFalsa = { id: "tmdb-serie-90228", midia: "serie", titulo: "Duna: A Profecia", tituloOriginal: null, ano: 2024, autoria: null, capa: null, nota: null };
/** Um livro que, na Open Library, tem 605 páginas. */
const DUNA: ItemDaBuscaFalsa = { id: "ol-OL893414W", midia: "livro", titulo: "Duna", tituloOriginal: null, ano: 1965, autoria: "Frank Herbert", capa: null, nota: null };
const HADES: ItemDaBuscaFalsa = { id: "igdb-113112", midia: "jogo", titulo: "Hades", tituloOriginal: null, ano: 2020, autoria: "Supergiant Games", capa: null, nota: null };
/** Um livro sem o número de páginas na Open Library. */
const SEM_PAGINAS: ItemDaBuscaFalsa = { id: "ol-OL28769034W", midia: "livro", titulo: "Livro sem páginas", tituloOriginal: null, ano: 2020, autoria: null, capa: null, nota: null };
const MATRIX: ItemDaBuscaFalsa = { id: "tmdb-filme-603", midia: "filme", titulo: "Matrix", tituloOriginal: null, ano: 1999, autoria: null, capa: null, nota: null };

const continueDeOndeParou = (page: Page) => page.getByRole("region", { name: "Continue de onde parou" });
const cards = (page: Page) => continueDeOndeParou(page).getByRole("list").getByRole("link");
/** O card pelo começo do nome que o leitor de tela ouve. */
const card = (page: Page, nome: string) => continueDeOndeParou(page).getByRole("listitem").filter({ has: page.getByRole("link", { name: new RegExp(`^${nome}`) }) });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** Adiciona pela Busca, que no celular tem o campo na página e no computador abre a lista por cima. */
async function adicionarPelaBusca(page: Page, item: ItemDaBuscaFalsa) {
  const midia = { livro: "livro", serie: "série", jogo: "jogo", filme: "filme" }[item.midia];
  const botao = `Adicionar ${item.titulo} (${midia}) ao backlog`;
  // A rota mais nova vale primeiro: a busca simulada passa a trazer só este item.
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: [item], foraDoAr: [] } }));
  await page.goto("/busca");
  if (test.info().project.name === "celular") {
    await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
    await esperarGravar(page, () => page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: botao }).click());
  } else {
    await page.getByRole("combobox", { name: "Buscar filme, série, jogo ou livro" }).fill("duna");
    await esperarGravar(page, () => page.getByRole("dialog", { name: "Resultados da busca" }).getByRole("button", { name: botao }).click());
  }
}

/** Abre a ficha e começa: Assistindo, Lendo ou Jogando. */
async function comecar(page: Page, item: ItemDaBuscaFalsa, status: string) {
  await page.goto(`/backlog/${item.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, status));
}

/**
 * Volta da ficha pelo "← Início", que fica no conteúdo, e não na barra do app. Antes, espera a
 * ficha terminar de gravar (os botões voltam a funcionar): o esperarGravar só espera a resposta
 * chegar, e o Next segura a navegação até a ação acabar.
 */
async function voltarAoInicio(page: Page) {
  const conteudo = page.getByRole("main");
  await expect(conteudo.getByRole("button", { disabled: true })).toHaveCount(0);
  await conteudo.getByRole("link", { name: "Início" }).click();
  await expect(page).toHaveURL(/\/inicio$/);
}

/** Começa a série e corrige para o T1 E3, pela ficha. */
async function comecarAProfeciaNoT1E3(page: Page) {
  await comecar(page, PROFECIA, "Assistindo");
  await page.getByRole("region", { name: "Último visto" }).getByRole("button", { name: "Corrigir episódio" }).click();
  await page.getByLabel("Temporada", { exact: true }).fill("1");
  await page.getByLabel("Episódio", { exact: true }).fill("3");
  await esperarGravar(page, () => page.getByRole("button", { name: "Salvar correção" }).click());
}

test("início: mostra os 4 títulos começados há mais tempo, e o Ver backlog mostra todos", async ({ page }) => {
  // A conta ganha 5 títulos e começa cada um, esperando o servidor: slow dá 90 s.
  test.slow();
  await contaComOsItens(page, [PROFECIA, DUNA, HADES]);
  await page.getByRole("link", { name: "Ir para o Início" }).click();

  await test.step("sem nada em andamento, o Início convida a escolher algo da estante", async () => {
    await expect(page.getByRole("heading", { name: "Nada em andamento" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Escolher algo da minha estante" })).toHaveAttribute("href", "/backlog?status=quero");
    await expect(page.getByRole("heading", { name: "Nível 1 · Aprendiz" })).toBeVisible();
    await semViolacoes(page);
  });

  await test.step("começar cinco títulos, um depois do outro", async () => {
    await adicionarPelaBusca(page, SEM_PAGINAS);
    await adicionarPelaBusca(page, MATRIX);
    await comecar(page, HADES, "Jogando");
    await comecarAProfeciaNoT1E3(page);
    await comecar(page, DUNA, "Lendo");
    await page.getByLabel("Em que página você está?").fill("120");
    await esperarGravar(page, () => page.getByRole("button", { name: "Salvar página" }).click());
    await comecar(page, SEM_PAGINAS, "Lendo");
    await comecar(page, MATRIX, "Assistindo");
  });

  await test.step("o Início mostra os 4 começados há mais tempo, nessa ordem, e o leitor de tela ouve onde parei", async () => {
    await page.goto("/inicio");
    await expect(cards(page)).toHaveText([
      /^Hades, Jogando · desde /,
      /^Duna: A Profecia, Último visto: T1 E3, Próximo: T1 E4, Assistindo · desde /,
      /^Duna, Página 120 de 605, Lendo · desde /,
      /^Livro sem páginas, Nenhuma página registrada, Lendo · desde /,
    ]);
    const profecia = card(page, "Duna: A Profecia");
    await expect(profecia.getByText("Último visto · T1 E3")).toBeVisible();
    await expect(profecia.getByText("Próximo · T1 E4")).toBeVisible();
    await expect(card(page, "Duna, Página").getByText("Página 120 de 605", { exact: true })).toBeVisible();
    await expect(continueDeOndeParou(page).getByRole("button")).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("Ver backlog mostra os 5 em andamento", async () => {
    await continueDeOndeParou(page).getByRole("link", { name: "Ver backlog" }).click();
    await expect(page).toHaveURL(/\/backlog\?status=em_andamento$/);
    await expect(page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem")).toHaveCount(5);
  });
});

test("início: o card abre a ficha, e voltar mostra o progresso e o nível novos", async ({ page }) => {
  // Grava várias vezes esperando o servidor: slow dá 90 s.
  test.slow();
  await contaComOsItens(page, [PROFECIA, DUNA, HADES]);
  await comecarAProfeciaNoT1E3(page);
  await page.goto("/inicio");

  await test.step("marcar o próximo episódio pela ficha e voltar: o card mostra o novo", async () => {
    await cards(page).filter({ hasText: /^Duna: A Profecia/ }).click();
    await expect(page).toHaveURL(/\/backlog\/tmdb-serie-90228\?de=inicio$/);
    await esperarGravar(page, () => page.getByRole("button", { name: "Marcar T1 E4 como visto" }).click());
    await voltarAoInicio(page);
    await expect(card(page, "Duna: A Profecia").getByText("Último visto · T1 E4")).toBeVisible();
    await expect(card(page, "Duna: A Profecia").getByText("Próximo · T1 E5")).toBeVisible();
  });

  await test.step("marcar por engano e desfazer: o card volta ao de antes", async () => {
    await cards(page).filter({ hasText: /^Duna: A Profecia/ }).click();
    await esperarGravar(page, () => page.getByRole("button", { name: "Marcar T1 E5 como visto" }).click());
    await esperarGravar(page, () => page.getByRole("button", { name: "Desfazer" }).click());
    await voltarAoInicio(page);
    await expect(card(page, "Duna: A Profecia").getByText("Último visto · T1 E4")).toBeVisible();
  });

  await test.step("concluir pela ficha tira a série do Início, e o nível sobe", async () => {
    await cards(page).filter({ hasText: /^Duna: A Profecia/ }).click();
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistida"));
    await voltarAoInicio(page);
    await expect(page.getByRole("heading", { name: "Nada em andamento" })).toBeVisible();
    // Era o último em andamento: o aviso de para onde ela foi vem junto
    // (docs/features/ql-04-concluir-e-avaliar.feature).
    const aviso = page.getByRole("status").filter({ hasText: "Duna: A Profecia foi para Concluídos" });
    await expect(aviso.getByRole("link", { name: "Ver nos concluídos" })).toHaveAttribute("href", "/backlog?status=concluido");
    // O chip da barra também mostra o XP: a conferência fica na caixa do nível. São 1.500 da
    // série e 500 do Primeiro Passo, a primeira conclusão da conta (QL-06).
    const nivel = page.getByRole("region", { name: "Nível 2 · Aprendiz" });
    await expect(nivel.getByText("2.000 XP", { exact: true })).toBeVisible();
    await expect(nivel.getByRole("progressbar", { name: "XP até o nível 3" })).toHaveAttribute("aria-valuetext", "1.000 / 2.000 XP até o nível 3");
    await semViolacoes(page);
  });
});
