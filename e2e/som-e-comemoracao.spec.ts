import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, contaComOsItens, esperarGravar, esperarOEfeitoDaFita, mudarStatusPara, type ItemDaBuscaFalsa } from "./apoio/backlog";
import { ligarConquistaDaTemporada } from "./apoio/banco";
import { esperarResponder } from "./apoio/conta";
import { escutarOApp } from "./apoio/som";

// "Ganhar XP comemora sempre" e "as estrelas tocam sempre", pedidos pelo Renato em 16/12/2026:
// docs/features/ql-04-concluir-e-avaliar.feature. Roda no computador e no celular, com o mouse e com
// o dedo, e mede o som que sai do navegador: pedir uma nota com o áudio travado não conta.

const FILME = { midia: "filme", tituloOriginal: null, ano: 1999, autoria: null, capa: null, nota: null } as const;
const MATRIX: ItemDaBuscaFalsa = { ...FILME, id: "tmdb-filme-603", titulo: "Matrix" };
/** Os 1.500 XP de um livro levam uma conta nova ao nível 2; os 500 de um filme, não. */
const DUNA: ItemDaBuscaFalsa = { ...FILME, midia: "livro", id: "ol-OL893414W", titulo: "Duna", ano: 1965, autoria: "Frank Herbert" };
const RELOADED: ItemDaBuscaFalsa = { ...FILME, id: "tmdb-filme-604", titulo: "Matrix Reloaded" };

const noCelular = () => test.info().project.name === "celular";
const caixa = (page: Page) => page.locator(".comemoracao");

/** Toca numa parte da faixa das estrelas (0,9 é a quinta inteira), com o dedo ou com o mouse. */
async function tocarNasEstrelas(page: Page, parte: number) {
  const faixa = page.locator(".dar-nota-estrelas");
  await faixa.evaluate((estrelas) => estrelas.scrollIntoView({ block: "center", behavior: "instant" }));
  const { x, y, width, height } = (await faixa.boundingBox())!;
  const [aqui, ali] = [x + width * parte, y + height / 2];
  if (noCelular()) await page.touchscreen.tap(aqui, ali);
  else await page.mouse.click(aqui, ali);
}

/** Abre a ficha de novo, como quem volta outro dia, e espera as estrelas responderem. */
async function recarregar(page: Page) {
  await page.reload();
  await esperarResponder(page, ".dar-nota-estrelas");
}

/** Guarda por onde a barra do nível passou, para conferir que ela encheu aos poucos. */
async function verABarra(page: Page) {
  await page.addInitScript(() => {
    const passou = new Set<string>();
    Object.assign(window, { passouNaBarra: passou });
    const ver = () => {
      const barra = document.querySelector<HTMLElement>(".comemoracao-barra-agora");
      if (barra) passou.add(barra.style.transform);
      if (document.querySelector(".subida-de-nivel")) passou.add("nível novo");
      requestAnimationFrame(ver);
    };
    requestAnimationFrame(ver);
  });
  return {
    passou: () => page.evaluate(() => [...(window as unknown as { passouNaBarra: Set<string> }).passouNaBarra]),
    zerar: () => page.evaluate(() => (window as unknown as { passouNaBarra: Set<string> }).passouNaBarra.clear()),
  };
}

test("ganhar XP sempre enche a barra e toca, e mexer nas estrelas sempre toca", { tag: "@celular" }, async ({ page }) => {
  // São duas contas de gravações: cria a conta, conclui um livro e um filme e dá quatro notas.
  test.setTimeout(150_000);
  const som = await escutarOApp(page);
  const barra = await verABarra(page);
  await contaComOsItens(page, [DUNA, RELOADED]);

  async function zerar() {
    await som.zerar();
    await barra.zerar();
  }
  /** Espera o som sair de verdade, e não só ser pedido. */
  async function esperarOSom() {
    await expect.poll(async () => (await som.ouvido()).pico, { timeout: 10_000 }).toBeGreaterThan(0.01);
  }
  async function esperarAComemoracao(titulo: string) {
    await expect(caixa(page).getByRole("heading", { name: titulo })).toBeVisible();
    await esperarOSom();
    await expect(caixa(page)).not.toHaveAttribute("data-animando", "true");
    expect((await barra.passou()).length).toBeGreaterThan(5);
  }

  await test.step("concluir pela lista de status: a barra enche, o nível 2 passa pela tela, e toca", async () => {
    await page.goto(`/backlog/${DUNA.id}`);
    await zerar();
    await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
    await esperarAComemoracao("Livro concluído");
    expect(await barra.passou()).toContain("nível novo");
    await expect(caixa(page).locator(".comemoracao-nivel-nome")).toHaveText("Você chegou ao nível 2");
  });

  await test.step("a primeira nota, dada outro dia: a barra enche, e toca", async () => {
    await recarregar(page);
    await expect(page.getByRole("button", { name: "Som", exact: true })).toBeVisible();
    await zerar();
    await esperarGravar(page, () => tocarNasEstrelas(page, 0.7));
    await esperarAComemoracao("Primeira nota");
    await expect(page.locator(".dar-nota-numero")).toHaveText("4");
  });

  await test.step("trocar a nota de um item já avaliado toca", async () => {
    await recarregar(page);
    await zerar();
    await esperarGravar(page, () => tocarNasEstrelas(page, 0.9));
    await esperarOSom();
    expect((await som.ouvido()).notas).toBe(5);
    await expect(page.locator(".dar-nota-numero")).toHaveText("5");
  });

  await test.step("tocar de novo na mesma nota toca outra vez", async () => {
    await zerar();
    await tocarNasEstrelas(page, 0.9);
    await esperarOSom();
    expect((await som.ouvido()).notas).toBe(5);
  });

  await test.step("depois de o áudio descansar, o próximo toque ainda toca", async () => {
    await expect.poll(async () => (await som.ouvido()).estado, { timeout: 15_000 }).toBe("suspended");
    await zerar();
    await tocarNasEstrelas(page, 0.9);
    await esperarOSom();
  });

  await test.step("concluir um filme pelo botão também: a barra enche, e toca", async () => {
    await page.goto(`/backlog/${RELOADED.id}`);
    await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
    await zerar();
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    await esperarAComemoracao("Filme concluído");
  });

  await test.step("com o som desligado, as estrelas acendem em silêncio", async () => {
    await recarregar(page);
    await page.getByRole("button", { name: "Som", exact: true }).click();
    await zerar();
    await esperarGravar(page, () => tocarNasEstrelas(page, 0.9));
    await expect(caixa(page).getByRole("heading", { name: "Primeira nota" })).toBeVisible();
    await expect(caixa(page)).not.toHaveAttribute("data-animando", "true");
    expect((await som.ouvido()).notas).toBe(0);
  });
});

// O progresso não dá XP, a não ser pela conquista de uma temporada (QL-06). Um episódio comum fica quieto.
test("terminar uma temporada que descobre enche a barra e toca, e um episódio comum fica em silêncio", async ({ page }) => {
  test.slow();
  const som = await escutarOApp(page);
  const ILHA: ItemDaBuscaFalsa = { ...FILME, midia: "serie", id: `tmdb-serie-99${Date.now()}${test.info().parallelIndex}`, titulo: "Ilha de Vidro" };
  ligarConquistaDaTemporada(ILHA.id, 1);
  await contaComOsItens(page, [ILHA]);
  await page.goto(`/backlog/${ILHA.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));

  await som.zerar();
  await esperarGravar(page, () => page.getByRole("button", { name: "Marcar T1 E1 como visto" }).click());
  await expect(page.getByText("T1 E1 marcado como visto.")).toBeVisible();
  await expect(caixa(page)).toHaveCount(0);
  expect((await som.ouvido()).notas).toBe(0);

  await esperarGravar(page, () => page.getByRole("button", { name: "Marcar T1 E2 como visto" }).click());
  const telinha = page.getByRole("dialog", { name: /^Conquista desbloqueada/ });
  await expect(telinha).toBeVisible();
  await expect.poll(async () => (await som.ouvido()).pico, { timeout: 10_000 }).toBeGreaterThan(0.01);
  // A cena da Lendária dura mais que os 5 s de um expect.
  await esperarOEfeitoDaFita(page);
  await telinha.getByRole("button", { name: "Continuar" }).click();
  await expect(telinha).toHaveCount(0);
  await expect(caixa(page).getByText("Você chegou ao nível 3", { exact: true })).toBeVisible();
});

// O Esquema "As ações antigas não dão mais conquista" de docs/features/ql-06-conquistas.feature.
test("abandonar não dá XP: a ficha não comemora, e nada toca", async ({ page }) => {
  test.slow();
  const som = await escutarOApp(page);
  await contaComOsItens(page, [MATRIX]);
  await page.goto(`/backlog/${MATRIX.id}`);
  await som.zerar();

  await esperarGravar(page, () => mudarStatusPara(page, "Abandonado"));

  await expect(page.getByText("Status mudado para Abandonado.")).toBeAttached();
  await expect(caixa(page)).toHaveCount(0);
  expect((await som.ouvido()).notas).toBe(0);
});
