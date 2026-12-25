import AxeBuilder from "@axe-core/playwright";
import { expect, test, type APIResponse, type Page } from "@playwright/test";
import {
  concluirPelaFicha,
  contaComOsItens,
  desmarcarAConclusao,
  esperarGravar,
  esperarOEfeitoDaFita,
  esperarOTitulo,
  mudarStatusPara,
  type ItemDaBuscaFalsa,
} from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// O card de story (QL-09): docs/features/ql-09-compartilhar.feature. O desenho do card tem os
// testes de unidade (src/lib/story/card.test.tsx); aqui, a imagem, quem pode pedi-la e o botão
// na ficha. O menu é simulado. Nada é publicado.

const MATRIX: ItemDaBuscaFalsa = { id: "tmdb-filme-603", midia: "filme", titulo: "Matrix", tituloOriginal: null, ano: 1999, autoria: null, capa: null, nota: null };

/** A largura e a altura de um PNG, lidas do cabeçalho dele. */
async function tamanhoDoPng(resposta: APIResponse) {
  const bytes = await resposta.body();
  return { largura: bytes.readUInt32BE(16), altura: bytes.readUInt32BE(20) };
}

test("story: da edição brasileira sem vínculo à página salva e ao card de livro", async ({ page }) => {
  // Arrange: a busca do primeiro acesso é simulada. Nenhuma chamada sai para o Google.
  const livro = {
    id: "gb-livro_1-a", midia: "livro", titulo: "Uma memória chamada império", autoria: "Arkady Martine",
    tituloOriginal: null, ano: null, capa: null, nota: null, volumeGoogle: "livro_1-a",
  } as const;
  await page.route("https://www.google.com/**", (rota) => rota.fulfill({ status: 204 }));
  await contaComOsItens(page, [livro]);
  await page.goto(`/backlog/${livro.id}`);
  await expect(page.getByRole("article").getByText("Nota do público: sem nota")).toBeVisible();

  // Act
  await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));
  const caixa = page.getByRole("region", { name: "Progresso" });
  await expect(caixa.getByLabel("Total de páginas")).toHaveValue("");
  await caixa.getByLabel("Em que página você está?", { exact: true }).fill("40");
  await caixa.getByLabel("Total de páginas").fill("300");
  await esperarGravar(page, () => caixa.getByRole("button", { name: "Salvar página" }).click());

  // Assert
  await page.reload();
  await expect(page.getByRole("article").getByText("Página 40 de 300", { exact: true })).toBeVisible();
  await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como lido"));
  const resposta = await page.request.get(`/api/story/${livro.id}`);
  expect(resposta.status()).toBe(200);
  expect(await tamanhoDoPng(resposta)).toEqual({ largura: 1080, altura: 1920 });
});

test("story: o card do filme concluído é um PNG de 1080 × 1920, e só de quem é dono e concluiu", async ({ page }, testInfo) => {
  test.slow();
  await contaComOsItens(page, [MATRIX]);
  await page.goto(`/backlog/${MATRIX.id}`);

  await test.step("antes de concluir, não há card", async () => {
    const resposta = await page.request.get(`/api/story/${MATRIX.id}`);
    expect(resposta.status()).toBe(404);
  });

  await test.step("concluído e com nota, o card é um PNG vertical com o nome do arquivo", async () => {
    await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    await esperarGravar(page, () => page.getByRole("group", { name: "Sua nota" }).getByRole("radio", { name: "4 estrelas e meia" }).check());

    const resposta = await page.request.get(`/api/story/${MATRIX.id}`);
    expect(resposta.status()).toBe(200);
    expect(resposta.headers()["content-type"]).toBe("image/png");
    expect(resposta.headers()["content-disposition"]).toBe('inline; filename="quest-log-matrix.png"');
    expect(resposta.headers()["cache-control"]).toContain("no-store");
    expect(await tamanhoDoPng(resposta)).toEqual({ largura: 1080, altura: 1920 });
    await testInfo.attach("card", { body: await resposta.body(), contentType: "image/png" });
  });

  await test.step("a frase só vai no corpo e respeita o limite", async () => {
    const url = `/api/story/${MATRIX.id}`;
    for (const tamanho of [79, 80, 81]) {
      const resposta = await page.request.post(url, { data: { frase: "A".repeat(tamanho) } });
      expect(resposta.status()).toBe(tamanho > 80 ? 400 : 200);
      expect(resposta.headers()["cache-control"]).toContain("private");
      if (tamanho <= 80) expect(await tamanhoDoPng(resposta)).toEqual({ largura: 1080, altura: 1920 });
    }
  });

  await test.step("um id que não está no backlog não tem card", async () => {
    const resposta = await page.request.get("/api/story/tmdb-filme-27205");
    expect(resposta.status()).toBe(404);
  });

  await test.step("outra pessoa não gera o card do Matrix desta conta", async () => {
    const outra = await page.context().browser()!.newContext({ baseURL: testInfo.project.use.baseURL });
    const pagina = await outra.newPage();
    await criarContaConfirmada(pagina);
    const resposta = await pagina.request.get(`/api/story/${MATRIX.id}`);
    expect(resposta.status()).toBe(404);
    expect((await pagina.request.post(`/api/story/${MATRIX.id}`, { data: { frase: "Minha frase" } })).status()).toBe(404);
    await outra.close();
  });
});

test("story: sem entrar, não há card", async ({ request }) => {
  const resposta = await request.get(`/api/story/${MATRIX.id}`);
  expect(resposta.status()).toBe(401);
  expect((await request.post(`/api/story/${MATRIX.id}`, { data: { frase: "Teste" } })).status()).toBe(401);
});

const botaoDoCard = (page: Page) => page.getByRole("button", { name: "Compartilhar", exact: true });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("story: prévia do concluído sem nota, envio só por escolha e download explícito", { tag: "@celular" }, async ({ page }, testInfo) => {
  test.slow();
  const celular = testInfo.project.name === "celular";
  const downloads: string[] = [];
  page.on("download", (arquivo) => { downloads.push(arquivo.suggestedFilename()); });

  // A tela larga aceita o PNG e a estreita não. Nenhuma largura decide o destino.
  await page.addInitScript((aceita) => {
    Object.defineProperty(navigator, "canShare", {
      value: (dados: ShareData) => aceita && dados.files?.[0] instanceof File && dados.files[0].type === "image/png",
    });
    Object.defineProperty(navigator, "share", {
      value: async (dados: ShareData) => {
        const raiz = document.documentElement;
        if (raiz.dataset.cancelar) throw new DOMException("fechou", "AbortError");
        const enviado = dados.files![0];
        const previa = document.querySelector<HTMLImageElement>("dialog img")!;
        const bytes = new Uint8Array(await (await fetch(previa.src)).arrayBuffer());
        const arquivo = new Uint8Array(await enviado.arrayBuffer());
        const iguais = bytes.length === arquivo.length && bytes.every((n, i) => n === arquivo[i]);
        raiz.dataset.enviado = [Object.keys(dados).join(), enviado.name, enviado.type, iguais].join(" ");
      },
    });
  }, !celular);
  await contaComOsItens(page, [MATRIX]);
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
  const abrir = botaoDoCard(page);
  const painel = page.getByRole("dialog", { name: "Compartilhar" });
  const salvar = painel.getByRole("link", { name: "Salvar imagem" });
  const enviar = painel.getByRole("button", { name: "Compartilhar com…" });
  const imagem = painel.getByRole("img", { name: "Prévia de Matrix" });

  await expect(abrir).toHaveCount(0);
  const daFicha = page.getByRole("button", { name: "Compartilhar ficha" });
  await expect(daFicha).toBeVisible();
  await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
  await expect(page.getByRole("heading", { name: "Filme concluído" })).toBeVisible();
  await expect(abrir).toBeVisible();
  // Um "Compartilhar" só: o link da ficha está na mesma janela.
  await expect(daFicha).toHaveCount(0);
  expect(await abrir.evaluate((e) => e.scrollWidth <= e.clientWidth && e.clientHeight < 50), "o nome numa linha só").toBe(true);
  await expect(painel).toHaveCount(0);
  await semViolacoes(page);
  await abrir.click();
  await expect(imagem).toBeVisible({ timeout: 30000 });
  await expect(salvar).toHaveAttribute("href", (await imagem.getAttribute("src"))!);
  await expect(painel.getByRole("button", { name: "Fechar" })).toBeFocused();
  await expect(painel.getByRole("button", { name: celular ? "Enviar link" : "Copiar link" })).toBeVisible();
  await semViolacoes(page);
  await testInfo.attach("prévia", { body: await page.screenshot(), contentType: "image/png" });
  if (celular) {
    await expect(enviar).toHaveCount(0);
  } else {
    await page.evaluate(() => { document.documentElement.dataset.cancelar = "sim"; });
    await enviar.click();
    await expect(enviar).toBeEnabled();
    await expect(painel.getByRole("alert")).toHaveCount(0);
    await page.evaluate(() => { delete document.documentElement.dataset.cancelar; });
    await enviar.click();
    await expect(page.locator("html")).toHaveAttribute("data-enviado", "files quest-log-matrix.png image/png true");
  }

  const frase = painel.getByRole("textbox", { name: "Frase (opcional)" });
  const pedido = page.waitForResponse(r => r.url().endsWith(`/api/story/${MATRIX.id}`) && r.request().method() === "POST");
  await frase.fill("Que filme!");
  expect((await pedido).request().postDataJSON()).toEqual({ frase: "Que filme!" });
  await expect(salvar).toBeVisible({ timeout: 30000 });
  expect(downloads).toEqual([]);
  const download = page.waitForEvent("download");
  await salvar.click();
  expect((await download).suggestedFilename()).toBe("quest-log-matrix.png");
  await page.keyboard.press("Escape");
  await expect(abrir).toBeFocused();

  await esperarGravar(page, () => page.getByRole("group", { name: "Sua nota" }).getByRole("radio", { name: "4 estrelas e meia" }).check());
  await abrir.click();
  await expect(frase).toHaveValue("");
  await expect(imagem).toBeVisible({ timeout: 30000 });
  await painel.getByRole("button", { name: "Fechar" }).click();
  await desmarcarAConclusao(page);
  await expect(abrir).toHaveCount(0);
});
