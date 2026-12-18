import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComOsItens, corrigirEpisodioPara, esperarATelaParar, esperarGravar, esperarOEfeitoDaFita, esperarOTitulo, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";

// O progresso dentro do item (QL-10, com a ficha da versão B de 08/12/2026):
// docs/features/ql-10-progresso.feature. A busca é simulada; os números do progresso vêm das
// fontes falsas (e2e/apoio/fontes-falsas.mjs), com as respostas gravadas do TMDB e da Open
// Library, e o progresso grava no Supabase local.

/** Um livro que, na Open Library, tem 605 páginas. */
const DUNA: ItemDaBuscaFalsa = { id: "ol-OL893414W", midia: "livro", titulo: "Duna", tituloOriginal: null, ano: 1965, autoria: "Frank Herbert", capa: null, nota: null };
/** Um livro sem o número de páginas na Open Library. */
const SEM_PAGINAS: ItemDaBuscaFalsa = { id: "ol-OL28769034W", midia: "livro", titulo: "Livro sem páginas", tituloOriginal: null, ano: 2020, autoria: null, capa: null, nota: null };
/** Uma série com 2 temporadas, de 6 e 8 episódios, sem os especiais. */
const PROFECIA: ItemDaBuscaFalsa = { id: "tmdb-serie-90228", midia: "serie", titulo: "Duna: A Profecia", tituloOriginal: null, ano: 2024, autoria: null, capa: null, nota: null };

/** A caixa do progresso: "Progresso" no livro, "Último visto" na série. */
const doLivro = (page: Page) => page.getByRole("region", { name: "Progresso" });
const daSerie = (page: Page) => page.getByRole("region", { name: "Último visto" });
/** A ficha inteira: a página do livro fica logo abaixo do título, fora da caixa. */
const ficha = (page: Page) => page.getByRole("article");
const PAGINA = "Em que página você está?";

/** Preenche os campos de um formulário do progresso e envia, esperando gravar se a tela aceitar. */
async function preencher(caixa: ReturnType<typeof doLivro>, campos: Record<string, string>, botao: string, { grava = true } = {}) {
  for (const [rotulo, valor] of Object.entries(campos)) await caixa.getByLabel(rotulo, { exact: true }).fill(valor);
  const enviar = () => caixa.getByRole("button", { name: botao }).click();
  if (grava) await esperarGravar(caixa.page(), enviar);
  else await enviar();
}

/** A confirmação usa o creme da tecla e a cor da mídia na estrela. */
async function conferirSalvo(caixa: ReturnType<typeof doLivro>, cor: string) {
  const botao = caixa.getByRole("button", { name: "Salvo", exact: true });
  await expect(botao).toBeVisible();
  await expect(botao).toHaveCSS("background-color", "rgb(244, 235, 208)");
  await expect(botao.locator("svg")).toHaveCSS("fill", cor);
}

async function semViolacoes(page: Page) {
  await esperarOTitulo(page);
  await esperarOEfeitoDaFita(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("progresso: o livro mostra a página perto do título, desfaz, pergunta na última e conclui com confirmação", async ({ page }) => {
  // A jornada grava várias vezes esperando o servidor e recarrega outras: slow dá 90 s, sem repetir.
  test.slow();
  await contaComOsItens(page, [DUNA]);
  await page.goto(`/backlog/${DUNA.id}`);

  await test.step("em Quero, o progresso não aparece", async () => {
    await expect(page.getByRole("heading", { name: "Duna", level: 1 })).toBeVisible();
    await expect(doLivro(page)).toHaveCount(0);
  });

  await test.step("ao começar a ler, o total vem da Open Library e fica atrás de corrigir", async () => {
    await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));
    await expect(ficha(page).getByText("Nenhuma página registrada")).toBeVisible();
    await expect(doLivro(page).getByLabel("Total de páginas")).toHaveCount(0);
    await doLivro(page).getByRole("button", { name: "Corrigir total de páginas" }).click();
    await expect(doLivro(page).getByLabel("Total de páginas")).toHaveValue("605");
  });

  await test.step("a página 0 e a 606 são recusadas, sem gravar", async () => {
    await preencher(doLivro(page), { [PAGINA]: "0" }, "Salvar página", { grava: false });
    await expect(doLivro(page).getByLabel(PAGINA)).toHaveAttribute("aria-invalid", "true");
    await expect(doLivro(page).getByText("A página vai de 1 a 10.000.")).toBeVisible();
    await preencher(doLivro(page), { [PAGINA]: "606" }, "Salvar página", { grava: false });
    await expect(doLivro(page).getByText("A página vai de 1 a 605.")).toBeVisible();
  });

  await test.step("os atalhos somam no campo, sem gravar, e tocar no número troca tudo", async () => {
    const campo = doLivro(page).getByLabel(PAGINA);
    await campo.fill("100");
    await doLivro(page).getByRole("button", { name: "+10 páginas" }).click();
    await doLivro(page).getByRole("button", { name: "Avançar 1 página" }).click();
    await expect(campo).toHaveValue("111");
    await expect(doLivro(page).getByRole("button", { name: "Salvar página 111" })).toBeVisible();
    await expect(ficha(page).getByText("Nenhuma página registrada")).toBeVisible();
    await campo.click();
    await page.keyboard.type("90");
    await expect(campo).toHaveValue("90");
  });

  await test.step("a página 120 fica gravada, logo abaixo do título, com a barra em 19%", async () => {
    await preencher(doLivro(page), { [PAGINA]: "120" }, "Salvar página");
    await conferirSalvo(doLivro(page), "rgb(70, 238, 126)");
    await expect(doLivro(page).getByText("Página 120 de 605 salva.")).toBeVisible();
    await expect(doLivro(page).getByRole("button", { name: "Salvar página", exact: true })).toBeEnabled();
    await expect(doLivro(page).getByRole("button", { name: "Desfazer" })).toBeEnabled();
    await page.reload();
    await expect(ficha(page).getByText("Página 120 de 605", { exact: true })).toBeVisible();
    await expect(doLivro(page).getByLabel(PAGINA)).toHaveValue("120");
    await expect(doLivro(page).getByRole("progressbar", { name: "Páginas lidas" })).toHaveAttribute("aria-valuenow", "19");
    // O trilho encolhia a zero de altura, e o avanço não aparecia (15/12/2026).
    const barra = doLivro(page).getByRole("progressbar", { name: "Páginas lidas" });
    await esperarATelaParar(page);
    expect((await barra.boundingBox())?.height).toBe(8);
    expect((await barra.locator(".progresso-barra-cheia").boundingBox())?.height).toBeGreaterThanOrEqual(6);
    await semViolacoes(page);
  });

  await test.step("salvar a 150 por engano e desfazer volta para a 120", async () => {
    await preencher(doLivro(page), { [PAGINA]: "150" }, "Salvar página");
    await expect(ficha(page).getByText("Página 150 de 605", { exact: true })).toBeVisible();
    await esperarGravar(page, () => doLivro(page).getByRole("button", { name: "Desfazer" }).click());
    await expect(doLivro(page).getByText("Desfeito: Página 120 de 605.")).toBeVisible();
    await page.reload();
    await expect(ficha(page).getByText("Página 120 de 605", { exact: true })).toBeVisible();
  });

  await test.step("a última página pergunta se terminou, e só salvar deixa o livro em Lendo", async () => {
    await preencher(doLivro(page), { [PAGINA]: "605" }, "Salvar página", { grava: false });
    const pergunta = page.getByRole("region", { name: "Página 605 é a última. Terminou?" });
    await expect(pergunta.getByRole("heading")).toBeFocused();
    await expect(pergunta.getByRole("button", { name: "Confirmar +1.500 XP" })).toBeVisible();
    await semViolacoes(page);
    await esperarGravar(page, () => pergunta.getByRole("button", { name: "Só salvar a página" }).click());
    await page.reload();
    await expect(ficha(page).getByText("Página 605 de 605", { exact: true })).toBeVisible();
    await expect(page.getByText(/^Lendo · /)).toBeVisible();
  });

  await test.step("concluir pela ficha pergunta antes, dá o XP, e o progresso some", async () => {
    await page.getByRole("button", { name: "Marcar como lido", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Marcar Duna como lido?" })).toBeFocused();
    await semViolacoes(page);
    await esperarGravar(page, () => concluirPelaFichaNaPergunta(page));
    await expect(page.getByRole("heading", { name: "Livro concluído" })).toHaveAccessibleDescription(
      "+1.500 XP, Você chegou ao nível 2",
    );
    await expect(doLivro(page)).toHaveCount(0);
  });
});

/** Na pergunta que já está aberta, confirma a conclusão do livro. */
async function concluirPelaFichaNaPergunta(page: Page) {
  await page.getByRole("region", { name: "Marcar Duna como lido?" }).getByRole("button", { name: "Confirmar +1.500 XP" }).click();
}

test("progresso: o livro sem o número na fonte registra só a página, e o total não fica menor que ela", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [SEM_PAGINAS]);
  await page.goto(`/backlog/${SEM_PAGINAS.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));

  await test.step("só a página 40: sem a barra e sem perguntar se terminou", async () => {
    await expect(doLivro(page).getByLabel("Total de páginas")).toHaveValue("");
    await preencher(doLivro(page), { [PAGINA]: "40" }, "Salvar página");
    await expect(ficha(page).getByText("Página 40", { exact: true })).toBeVisible();
    await expect(doLivro(page).getByRole("progressbar")).toHaveCount(0);
    await expect(page.getByText(/Terminou\?/)).toHaveCount(0);
  });

  await test.step("um total menor que a página é recusado, e o de 300 fica gravado", async () => {
    await preencher(doLivro(page), { "Total de páginas": "39" }, "Salvar página", { grava: false });
    await expect(doLivro(page).getByText("O total não pode ser menor que a página em que você está.")).toBeVisible();
    await preencher(doLivro(page), { "Total de páginas": "300" }, "Salvar página");
    await page.reload();
    await expect(ficha(page).getByText("Página 40 de 300", { exact: true })).toBeVisible();
  });

  await test.step("no Backlog, o card mostra a página", async () => {
    await page.goto("/backlog");
    const card = page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem");
    await expect(card.getByText("Página 40 de 300", { exact: true })).toBeVisible();
  });
});

test("progresso: a série mostra o último visto, marca o próximo, desfaz, corrige e, pausada, só mostra onde parou", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [PROFECIA]);
  await page.goto(`/backlog/${PROFECIA.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));

  await test.step("sem progresso, o botão marca o T1 E1", async () => {
    await expect(daSerie(page).getByText("Nenhum episódio marcado")).toBeVisible();
    await esperarGravar(page, () => daSerie(page).getByRole("button", { name: "Marcar T1 E1 como visto" }).click());
    await conferirSalvo(daSerie(page), "rgb(255, 92, 192)");
    await expect(daSerie(page).getByText("T1 E1", { exact: true })).toBeVisible();
    await expect(daSerie(page).getByText("Próximo: T1 E2")).toBeVisible();
    await expect(daSerie(page).getByRole("button", { name: "Marcar T1 E2 como visto" })).toBeEnabled();
    await expect(daSerie(page).getByRole("button", { name: "Desfazer" })).toBeEnabled();
  });

  await test.step("corrigir para o T1 E6, e o próximo é o primeiro da temporada 2", async () => {
    await corrigirEpisodioPara(page, 1, 6);
    await expect(daSerie(page).getByRole("button", { name: "Desfazer" })).toBeVisible();
    await page.reload();
    await expect(daSerie(page).getByText("T1 E6", { exact: true })).toBeVisible();
    await esperarGravar(page, () => daSerie(page).getByRole("button", { name: "Marcar T2 E1 como visto" }).click());
    await page.reload();
    await expect(daSerie(page).getByText("T2 E1", { exact: true })).toBeVisible();
    // 7 de 14 episódios vistos.
    await expect(daSerie(page).getByRole("progressbar", { name: "Episódios vistos" })).toHaveAttribute("aria-valuenow", "50");
    await expect(daSerie(page).getByText("7 de 14 episódios · 50%")).toBeVisible();
    await semViolacoes(page);
  });

  await test.step("marcar o T2 E2 por engano e desfazer volta para o T2 E1", async () => {
    await esperarGravar(page, () => daSerie(page).getByRole("button", { name: "Marcar T2 E2 como visto" }).click());
    await esperarGravar(page, () => daSerie(page).getByRole("button", { name: "Desfazer" }).click());
    await page.reload();
    await expect(daSerie(page).getByText("T2 E1", { exact: true })).toBeVisible();
  });

  await test.step("a grade só oferece as 2 temporadas e os 8 episódios da segunda, e cancelar não muda nada", async () => {
    await daSerie(page).getByRole("button", { name: "Corrigir episódio" }).click();
    await expect(daSerie(page).getByRole("radio", { name: /^Temporada/ })).toHaveCount(2);
    await expect(daSerie(page).getByRole("button", { name: /^Episódio/ })).toHaveCount(8);
    await semViolacoes(page);
    await daSerie(page).getByRole("button", { name: "Cancelar" }).click();
    await expect(daSerie(page).getByText("T2 E1", { exact: true })).toBeVisible();
  });

  await test.step("o último episódio pergunta se terminou, e só marcar deixa a série em andamento", async () => {
    await corrigirEpisodioPara(page, 2, 7);
    await daSerie(page).getByRole("button", { name: "Marcar T2 E8 como visto" }).click();
    const pergunta = page.getByRole("region", { name: "T2 E8 é o último episódio. Terminou?" });
    await expect(pergunta.getByRole("button", { name: "Confirmar +1.500 XP" })).toBeVisible();
    await semViolacoes(page);
    await esperarGravar(page, () => pergunta.getByRole("button", { name: "Só marcar o episódio" }).click());
    await expect(daSerie(page).getByText("Você viu o último episódio")).toBeVisible();
    await expect(daSerie(page).getByRole("button", { name: /como visto/ })).toHaveCount(0);
  });

  await test.step("pausada, a série só mostra onde parou", async () => {
    await esperarGravar(page, () => mudarStatusPara(page, "Pausado"));
    await expect(daSerie(page).getByText("T2 E8", { exact: true })).toBeVisible();
    await expect(daSerie(page).getByRole("button")).toHaveCount(0);
    await expect(daSerie(page).getByRole("spinbutton")).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("no Backlog, o card diz que não há próximo episódio, e o leitor de tela ouve", async () => {
    await page.goto("/backlog");
    const card = page.getByRole("list", { name: "Seu backlog" }).getByRole("listitem");
    await expect(card.getByText("Você viu o último episódio", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: /^Duna: A Profecia, série, .*Pausado.*, Você viu o último episódio/ })).toBeVisible();
    // No último episódio, a parte cheia da barra fina ocupa o trilho inteiro.
    const [cheia, trilho] = await Promise.all([card.locator(".progresso-barra-cheia").boundingBox(), card.locator(".progresso-barra").boundingBox()]);
    expect((cheia?.width ?? 0) / (trilho?.width ?? 1)).toBeGreaterThan(0.95);
    await semViolacoes(page);
  });
});

// Da revisão de UX de 14/12/2026: ao lado da capa, o botão quebrava em quatro linhas. Decidido em
// 15/12/2026: tudo o que se faz na ficha fica abaixo da capa, com a largura toda.
test("progresso: num celular de 360 px, o episódio se marca num botão de uma linha, abaixo da capa", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 360, height: 800 });
  await contaComOsItens(page, [PROFECIA]);
  await page.goto(`/backlog/${PROFECIA.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
  const marcar = daSerie(page).getByRole("button", { name: "Marcar T1 E1 como visto" });
  await expect(marcar).toBeVisible();
  await esperarATelaParar(page);
  const [inteira, capa, caixa, botao] = await Promise.all([
    ficha(page).boundingBox(),
    ficha(page).locator(".pagina-do-item-capa").boundingBox(),
    daSerie(page).boundingBox(),
    marcar.boundingBox(),
  ]);
  if (!inteira || !capa || !caixa || !botao) throw new Error("A ficha não apareceu inteira.");
  expect(caixa.y).toBeGreaterThanOrEqual(capa.y + capa.height);
  expect(caixa.width).toBeCloseTo(inteira.width, 0);
  expect(botao.height).toBe(48);
  await semViolacoes(page);
});

// Achado na revisão do P6, em 09/12/2026: num celular de 360 px, o campo da página passava da caixa
// do progresso e alargava a tela para o lado.
test("progresso: num celular de 360 px, os campos do livro cabem na caixa e a tela não rola para o lado", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 360, height: 800 });
  await contaComOsItens(page, [DUNA]);
  await page.goto(`/backlog/${DUNA.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));

  /** Quantos px cada campo passa da caixa, e quanto a tela rola para o lado. */
  async function sobras() {
    const caixa = (await doLivro(page).boundingBox())!;
    const campos = await doLivro(page).locator("input").evaluateAll((entradas) => entradas.map((entrada) => entrada.getBoundingClientRect().right));
    const tela = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    return { campos: campos.map((direita) => Math.max(0, Math.round(direita - (caixa.x + caixa.width)))), tela };
  }

  await test.step("só a página", async () => {
    await expect(doLivro(page).getByLabel(PAGINA)).toBeVisible();
    expect(await sobras()).toEqual({ campos: [0], tela: 0 });
  });

  await test.step("com o total aberto para corrigir", async () => {
    await doLivro(page).getByRole("button", { name: "Corrigir total de páginas" }).click();
    await expect(doLivro(page).getByLabel("Total de páginas")).toBeVisible();
    expect(await sobras()).toEqual({ campos: [0, 0], tela: 0 });
  });
});
