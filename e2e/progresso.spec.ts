import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComOsItens, esperarGravar, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";

// O progresso dentro do item (QL-10): docs/features/ql-10-progresso.feature. A busca é
// simulada; os números do progresso vêm das fontes falsas (e2e/apoio/fontes-falsas.mjs), com
// as respostas gravadas do TMDB e da Open Library, e o progresso grava no Supabase local.

/** Um livro que, na Open Library, tem 605 páginas. */
const DUNA: ItemDaBuscaFalsa = { id: "ol-OL893414W", midia: "livro", titulo: "Duna", tituloOriginal: null, ano: 1965, autoria: "Frank Herbert", capa: null, nota: null };
/** Um livro sem o número de páginas na Open Library. */
const SEM_PAGINAS: ItemDaBuscaFalsa = { id: "ol-OL28769034W", midia: "livro", titulo: "Livro sem páginas", tituloOriginal: null, ano: 2020, autoria: null, capa: null, nota: null };
/** Uma série com 2 temporadas, de 6 e 8 episódios, sem os especiais. */
const PROFECIA: ItemDaBuscaFalsa = { id: "tmdb-serie-90228", midia: "serie", titulo: "Duna: A Profecia", tituloOriginal: null, ano: 2024, autoria: null, capa: null, nota: null };

const progresso = (page: Page) => page.getByRole("region", { name: "Progresso" });

/** Preenche os dois campos de um formulário do progresso e envia, esperando gravar se a tela aceitar. */
async function preencher(page: Page, campos: Record<string, string>, botao: string, { grava = true } = {}) {
  for (const [rotulo, valor] of Object.entries(campos)) await progresso(page).getByLabel(rotulo, { exact: true }).fill(valor);
  const enviar = () => progresso(page).getByRole("button", { name: botao }).click();
  if (grava) await esperarGravar(page, enviar);
  else await enviar();
}

async function semViolacoes(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("progresso: o livro traz o total da Open Library, recusa a página fora dele e sugere concluir no fim", async ({ page }) => {
  // A jornada grava seis vezes esperando o servidor e recarrega duas: slow dá 90 s, sem repetir.
  test.slow();
  await contaComOsItens(page, [DUNA]);
  await page.goto(`/backlog/${DUNA.id}`);

  await test.step("em Quero, o progresso não aparece", async () => {
    await expect(page.getByRole("heading", { name: "Duna", level: 1 })).toBeVisible();
    await expect(progresso(page)).toHaveCount(0);
  });

  await test.step("ao começar a ler, o total vem da Open Library", async () => {
    await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));
    await expect(progresso(page).getByText("Nenhuma página registrada")).toBeVisible();
    await expect(progresso(page).getByLabel("Total de páginas")).toHaveValue("605");
  });

  await test.step("a página 0 e a 606 são recusadas, sem gravar", async () => {
    await preencher(page, { Página: "0" }, "Salvar página", { grava: false });
    await expect(progresso(page).getByLabel("Página", { exact: true })).toHaveAttribute("aria-invalid", "true");
    await expect(progresso(page).getByText("A página vai de 1 a 10.000.")).toBeVisible();
    await preencher(page, { Página: "606" }, "Salvar página", { grava: false });
    await expect(progresso(page).getByText("A página vai de 1 a 605.")).toBeVisible();
  });

  await test.step("a página 120 fica gravada, com a barra em 19%", async () => {
    await preencher(page, { Página: "120" }, "Salvar página");
    await expect(progresso(page).getByText("página 120 de 605", { exact: true })).toBeVisible();
    await page.reload();
    await expect(progresso(page).getByText("página 120 de 605", { exact: true })).toBeVisible();
    await expect(progresso(page).getByRole("progressbar", { name: "Progresso" })).toHaveAttribute("aria-valuenow", "19");
    await expect(progresso(page).getByText("Terminou?")).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("a última página sugere concluir, e o livro continua em Lendo", async () => {
    await preencher(page, { Página: "605" }, "Salvar página");
    await expect(progresso(page).getByText("Terminou?")).toBeVisible();
    await expect(progresso(page).getByRole("progressbar", { name: "Progresso" })).toHaveAttribute("aria-valuenow", "100");
    await page.reload();
    await expect(page.getByText(/^Lendo · /)).toBeVisible();
    await semViolacoes(page);
  });

  await test.step("aceitar a sugestão conclui o livro e dá o XP, e o progresso some", async () => {
    await esperarGravar(page, () => progresso(page).getByRole("button", { name: "Marcar como concluído" }).click());
    await expect(page.getByRole("status").filter({ has: page.locator(".aviso-de-xp") })).toHaveText("+1.500 XP, Você chegou ao nível 2");
    await expect(progresso(page)).toHaveCount(0);
  });
});

test("progresso: o livro sem o número na fonte registra só a página, e o total não fica menor que ela", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [SEM_PAGINAS]);
  await page.goto(`/backlog/${SEM_PAGINAS.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));

  await test.step("só a página 40: sem a barra e sem a sugestão de concluir", async () => {
    await expect(progresso(page).getByLabel("Total de páginas")).toHaveValue("");
    await preencher(page, { Página: "40" }, "Salvar página");
    await expect(progresso(page).getByText("página 40", { exact: true })).toBeVisible();
    await expect(progresso(page).getByRole("progressbar")).toHaveCount(0);
    await expect(progresso(page).getByText("Terminou?")).toHaveCount(0);
  });

  await test.step("um total menor que a página é recusado, e o de 300 fica gravado", async () => {
    await preencher(page, { "Total de páginas": "39" }, "Salvar página", { grava: false });
    await expect(progresso(page).getByText("O total não pode ser menor que a página em que você está.")).toBeVisible();
    await preencher(page, { "Total de páginas": "300" }, "Salvar página");
    await page.reload();
    await expect(progresso(page).getByText("página 40 de 300", { exact: true })).toBeVisible();
  });

  await test.step("no Backlog, o card mostra a página", async () => {
    await page.goto("/backlog");
    const card = page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem");
    await expect(card.getByText("página 40 de 300", { exact: true })).toBeVisible();
  });
});

test("progresso: a série marca mais um episódio, passa de temporada e, pausada, só mostra onde parou", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [PROFECIA]);
  await page.goto(`/backlog/${PROFECIA.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));

  await test.step("sem progresso, mais um episódio é o T1 · E1", async () => {
    await expect(progresso(page).getByText("Nenhum episódio marcado")).toBeVisible();
    await esperarGravar(page, () => progresso(page).getByRole("button", { name: "Mais um episódio" }).click());
    await expect(progresso(page).getByText("T1 · E1", { exact: true })).toBeVisible();
  });

  await test.step("do último episódio da temporada 1, mais um leva ao T2 · E1", async () => {
    await preencher(page, { Temporada: "1", Episódio: "6" }, "Ir para o episódio");
    await expect(progresso(page).getByText("T1 · E6", { exact: true })).toBeVisible();
    await esperarGravar(page, () => progresso(page).getByRole("button", { name: "Mais um episódio" }).click());
    await expect(progresso(page).getByText("T2 · E1", { exact: true })).toBeVisible();
    await page.reload();
    await expect(progresso(page).getByText("T2 · E1", { exact: true })).toBeVisible();
    // 7 de 14 episódios vistos.
    await expect(progresso(page).getByRole("progressbar", { name: "Progresso" })).toHaveAttribute("aria-valuenow", "50");
  });

  await test.step("a temporada 3 e o episódio 9 da temporada 2 são recusados", async () => {
    await preencher(page, { Temporada: "3", Episódio: "1" }, "Ir para o episódio", { grava: false });
    await expect(progresso(page).getByText("A temporada vai de 1 a 2.")).toBeVisible();
    await preencher(page, { Temporada: "2", Episódio: "9" }, "Ir para o episódio", { grava: false });
    await expect(progresso(page).getByText("A temporada 2 vai do episódio 1 ao 8.")).toBeVisible();
  });

  await test.step("o último episódio sugere concluir, sem o mais um", async () => {
    await preencher(page, { Temporada: "2", Episódio: "8" }, "Ir para o episódio");
    await expect(progresso(page).getByText("Terminou?")).toBeVisible();
    await expect(progresso(page).getByRole("button", { name: "Mais um episódio" })).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("pausada, a série só mostra onde parou", async () => {
    await esperarGravar(page, () => mudarStatusPara(page, "Pausado"));
    await expect(progresso(page).getByText("T2 · E8", { exact: true })).toBeVisible();
    await expect(progresso(page).getByRole("button")).toHaveCount(0);
    await expect(progresso(page).getByRole("spinbutton")).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("no Backlog, o card mostra onde a série parou, e o leitor de tela ouve", async () => {
    await page.goto("/backlog");
    const card = page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem");
    await expect(card.getByText("T2 · E8", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Duna: A Profecia, série, .*Pausado.*, T2 · E8/ })).toBeVisible();
    // No último episódio, a parte cheia da barra fina ocupa o trilho inteiro.
    const [cheia, trilho] = await Promise.all([card.locator(".progresso-barra-cheia").boundingBox(), card.locator(".progresso-barra").boundingBox()]);
    expect((cheia?.width ?? 0) / (trilho?.width ?? 1)).toBeGreaterThan(0.95);
    await semViolacoes(page);
  });
});
