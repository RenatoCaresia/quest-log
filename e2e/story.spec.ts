import { expect, test, type APIResponse } from "@playwright/test";
import { concluirPelaFicha, contaComOsItens, esperarGravar, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// A rota do card de story (QL-09): docs/features/ql-09-compartilhar.feature. O desenho do card
// tem os testes de unidade (src/lib/story/card.test.tsx); aqui, a imagem e quem pode pedi-la.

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
