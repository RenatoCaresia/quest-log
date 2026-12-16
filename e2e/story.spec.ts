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
// na ficha. No celular, o menu do aparelho é de mentira: o Playwright não abre o de verdade.

const MATRIX: ItemDaBuscaFalsa = { id: "tmdb-filme-603", midia: "filme", titulo: "Matrix", tituloOriginal: null, ano: 1999, autoria: null, capa: null, nota: null };

/** A largura e a altura de um PNG, lidas do cabeçalho dele. */
async function tamanhoDoPng(resposta: APIResponse) {
  const bytes = await resposta.body();
  return { largura: bytes.readUInt32BE(16), altura: bytes.readUInt32BE(20) };
}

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
    await outra.close();
  });
});

test("story: sem entrar, não há card", async ({ request }) => {
  const resposta = await request.get(`/api/story/${MATRIX.id}`);
  expect(resposta.status()).toBe(401);
});

/** O botão do card, com o nome de cada tela. */
const botaoDoCard = (page: Page, celular: boolean) =>
  page.getByRole("button", { name: celular ? "Compartilhar nos stories" : "Baixar o card do story", exact: true });

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

test("story: o botão aparece só no concluído e entrega o card, pelo menu no celular e baixando no computador", async ({ page }, testInfo) => {
  test.slow();
  const celular = testInfo.project.name === "celular";
  // O menu do aparelho, de mentira: guarda o arquivo, ou faz de conta que a pessoa fechou o menu.
  await page.addInitScript(() => {
    const janela = window as unknown as { compartilhados: string[]; fecharOMenu: boolean };
    janela.compartilhados = [];
    janela.fecharOMenu = false;
    Object.assign(navigator, {
      canShare: (dados: ShareData) => Boolean(dados.files?.length),
      share: async (dados: ShareData) => {
        if (janela.fecharOMenu) throw new DOMException("fechou", "AbortError");
        janela.compartilhados.push(...(dados.files ?? []).map((arquivo) => `${arquivo.name} ${arquivo.type} ${arquivo.size > 0}`));
      },
    });
  });
  await contaComOsItens(page, [MATRIX]);
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));

  await test.step("em andamento, não há o botão", async () => {
    await expect(page.getByRole("button", { name: "Marcar como assistido", exact: true })).toBeVisible();
    await expect(botaoDoCard(page, celular)).toHaveCount(0);
  });

  await test.step("logo depois de concluir, o botão aparece junto do resultado", async () => {
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    await expect(page.getByRole("heading", { name: "Filme concluído" })).toBeVisible();
    await expect(botaoDoCard(page, celular)).toBeVisible();
    await semViolacoes(page);
  });

  if (celular) {
    await test.step("no celular, o menu do aparelho recebe o PNG do card", async () => {
      // O primeiro card do servidor leva alguns segundos para ser desenhado: espera por ele, e não pelo relógio.
      const card = page.waitForResponse(`**/api/story/${MATRIX.id}`);
      await botaoDoCard(page, celular).click();
      await (await card).finished();
      await expect.poll(() => page.evaluate(() => (window as unknown as { compartilhados: string[] }).compartilhados)).toEqual([
        "quest-log-matrix.png image/png true",
      ]);
      await expect(page.getByText("Não deu para gerar o card agora.")).toHaveCount(0);
    });

    await test.step("fechar o menu sem escolher nada não avisa nada", async () => {
      await page.evaluate(() => ((window as unknown as { fecharOMenu: boolean }).fecharOMenu = true));
      await botaoDoCard(page, celular).click();
      await expect(botaoDoCard(page, celular)).toBeEnabled();
      await expect(botaoDoCard(page, celular)).not.toHaveAttribute("aria-disabled");
      await expect(page.getByText("Não deu para gerar o card agora.")).toHaveCount(0);
    });
  } else {
    await test.step("no computador, o card é baixado com o nome do filme", async () => {
      const download = page.waitForEvent("download");
      await botaoDoCard(page, celular).click();
      expect((await download).suggestedFilename()).toBe("quest-log-matrix.png");
    });
  }

  await test.step("desmarcar a conclusão tira o botão", async () => {
    await desmarcarAConclusao(page);
    await expect(botaoDoCard(page, celular)).toHaveCount(0);
  });
});
