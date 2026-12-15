import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, contaComOsItens, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";

// O Início em lista (QL-08, decidido em 14/12/2026): docs/features/ql-08-inicio-e-perfil.feature. A busca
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

const emAndamento = (page: Page) => page.getByRole("region", { name: "Em andamento" });
const cards = (page: Page) => emAndamento(page).getByRole("list").getByRole("link");
/** O card pelo começo do nome que o leitor de tela ouve: o título e a vírgula. */
const card = (page: Page, titulo: string) => emAndamento(page).getByRole("listitem").filter({ has: page.getByRole("link", { name: new RegExp(`^${titulo},`) }) });
const linkDoCard = (page: Page, titulo: string) => emAndamento(page).getByRole("link", { name: new RegExp(`^${titulo},`) });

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
  // O card de onde a pessoa saiu vai na âncora, e o Início a tira depois de devolver o foco.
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

test("início: mostra primeiro o que avançou por último, e o Ver backlog mostra todos", async ({ page }) => {
  // A conta ganha 5 títulos e começa cada um, esperando o servidor: slow dá 90 s.
  test.slow();
  await contaComOsItens(page, [PROFECIA, DUNA, HADES]);
  await page.getByRole("link", { name: "Ir para o Início" }).click();

  await test.step("sem nada em andamento, o Início convida a escolher na estante", async () => {
    await expect(page.getByRole("heading", { name: "Nada em andamento" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Escolher na estante" })).toHaveAttribute("href", "/backlog?status=quero");
    await expect(page.getByRole("region", { name: "Seu nível" }).getByRole("link", { name: /^Perfil: nível 1, Aprendiz, 0 XP no total/ })).toBeVisible();
    await semViolacoes(page);
  });

  await test.step("começar cinco títulos, um depois do outro", async () => {
    await adicionarPelaBusca(page, SEM_PAGINAS);
    await adicionarPelaBusca(page, MATRIX);
    await comecarAProfeciaNoT1E3(page);
    await comecar(page, HADES, "Jogando");
    await comecar(page, DUNA, "Lendo");
    await page.getByLabel("Em que página você está?").fill("120");
    await esperarGravar(page, () => page.getByRole("button", { name: "Salvar página" }).click());
    await comecar(page, SEM_PAGINAS, "Lendo");
    await comecar(page, MATRIX, "Assistindo");
  });

  await test.step("o Início mostra os 4 mais recentes, o primeiro em destaque, e o leitor de tela ouve onde parei", async () => {
    await page.goto("/inicio");
    await expect(cards(page)).toHaveText([
      "Matrix, Filme, Assistindo",
      "Livro sem páginas, Livro, Nenhuma página registrada",
      "Duna, Livro, Página 120 de 605",
      "Hades, Jogo, Jogando",
    ]);
    await expect(card(page, "Duna").getByText("Página 120 de 605", { exact: true })).toBeVisible();
    await expect(emAndamento(page).getByRole("button")).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("um quinto título com o progresso salvo agora entra no topo", async () => {
    await linkDoCard(page, "Matrix").focus();
    await page.goto(`/backlog/${PROFECIA.id}?de=inicio`);
    await esperarGravar(page, () => page.getByRole("button", { name: "Marcar T1 E4 como visto" }).click());
    await voltarAoInicio(page);
    await expect(cards(page)).toHaveText([
      "Duna: A Profecia, Série, Próximo: T1 E5, Último visto: T1 E4",
      "Matrix, Filme, Assistindo",
      "Livro sem páginas, Livro, Nenhuma página registrada",
      "Duna, Livro, Página 120 de 605",
    ]);
    await expect(card(page, "Duna: A Profecia").getByText("Último visto · T1 E4")).toBeVisible();
    await expect(card(page, "Duna: A Profecia").getByText("Próximo · T1 E5")).toBeVisible();
  });

  await test.step("Ver backlog mostra os 5 em andamento", async () => {
    await emAndamento(page).getByRole("link", { name: "Ver backlog" }).click();
    await expect(page).toHaveURL(/\/backlog\?status=em_andamento$/);
    await expect(page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem")).toHaveCount(5);
  });
});

test("início: abrir a ficha e voltar devolve o foco, e só o progresso salvo muda a ordem", async ({ page }) => {
  // Grava várias vezes esperando o servidor: slow dá 90 s.
  test.slow();
  await contaComOsItens(page, [PROFECIA, DUNA, HADES]);
  await comecar(page, DUNA, "Lendo");
  await page.getByLabel("Em que página você está?").fill("120");
  await esperarGravar(page, () => page.getByRole("button", { name: "Salvar página" }).click());
  await comecarAProfeciaNoT1E3(page);
  await comecar(page, HADES, "Jogando");
  await page.goto("/inicio");
  const antes = ["Hades, Jogo, Jogando", "Duna: A Profecia, Série, Próximo: T1 E4", "Duna, Livro, Página 120 de 605"];

  await test.step("abrir Duna e voltar sem mudar nada: a ordem fica, e o foco volta ao card", async () => {
    await expect(cards(page)).toHaveText(antes);
    await linkDoCard(page, "Duna").click();
    await expect(page).toHaveURL(/\/backlog\/ol-OL893414W\?de=inicio$/);
    await voltarAoInicio(page);
    await expect(linkDoCard(page, "Duna")).toBeFocused();
    await expect(cards(page)).toHaveText(antes);
  });

  await test.step("salvar a página 172 e voltar: Duna sobe para o destaque, e continua lá depois de recarregar", async () => {
    await linkDoCard(page, "Duna").click();
    await page.getByLabel("Em que página você está?").fill("172");
    await esperarGravar(page, () => page.getByRole("button", { name: "Salvar página" }).click());
    await voltarAoInicio(page);
    await expect(linkDoCard(page, "Duna")).toBeFocused();
    const esperado = ["Duna, Livro, Página 172 de 605", antes[0], antes[1]];
    await expect(cards(page)).toHaveText(esperado);
    await page.reload();
    await expect(cards(page)).toHaveText(esperado);
    await expect(card(page, "Duna").getByText("Página 172 de 605", { exact: true })).toBeVisible();
  });

  await test.step("marcar por engano e desfazer: o card volta ao de antes", async () => {
    await linkDoCard(page, "Duna: A Profecia").click();
    await esperarGravar(page, () => page.getByRole("button", { name: "Marcar T1 E4 como visto" }).click());
    await esperarGravar(page, () => page.getByRole("button", { name: "Desfazer" }).click());
    await voltarAoInicio(page);
    await expect(linkDoCard(page, "Duna: A Profecia")).toHaveText(/Próximo: T1 E4/);
  });

  await test.step("concluir pela ficha tira a série do Início, e o nível sobe", async () => {
    await linkDoCard(page, "Duna: A Profecia").click();
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistida"));
    await voltarAoInicio(page);
    await expect(linkDoCard(page, "Duna: A Profecia")).toHaveCount(0);
    await expect(cards(page)).toHaveCount(2);
    // O chip da barra também mostra o XP: a conferência fica no cartão do nível. São 1.500 da
    // série e 500 do Primeiro Passo, a primeira conclusão da conta (QL-06).
    const nivel = page.getByRole("region", { name: "Seu nível" });
    await expect(nivel.getByRole("link", { name: /^Perfil: nível 2, Aprendiz, 2\.000 XP no total\. Faltam 1\.000 XP para o nível 3/ })).toBeVisible();
    await expect(nivel.getByText("2.000 XP no total", { exact: true })).toBeVisible();
    await semViolacoes(page);
  });
});
