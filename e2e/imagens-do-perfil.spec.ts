import { readFile } from "node:fs/promises";
import { join } from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarOEfeitoDaFita } from "./apoio/backlog";
import { idDaConta, imagensNaPasta } from "./apoio/banco";
import { criarContaConfirmada, SENHA_DE_TESTE } from "./apoio/conta";

// As imagens próprias do cartão (QL-13): docs/features/ql-13-perfil.feature, "Fatia 3: as imagens próprias".
// Envia de verdade para o balde do Supabase local. Que outra pessoa não abre, não muda e não apaga a imagem
// está nos testes do banco, em supabase/tests/database/imagens-do-perfil.test.sql.

const cartao = (page: Page) => page.getByRole("region", { name: "Cartão de identidade" });
const janela = (page: Page) => page.getByRole("dialog", { name: "Editar perfil" });
const previa = (page: Page) => janela(page).getByRole("region", { name: "Prévia do cartão" });
const importar = (page: Page) => janela(page).getByLabel(/^Importar (imagem|outra)$/);
const ENDERECO_DO_BALDE = /\/storage\/v1\/object\/sign\/imagens-do-perfil\//;

/** Uma imagem de verdade, do próprio app, como se viesse do aparelho. */
async function imagem(arquivo: string, nome: string, mimeType: string) {
  return { name: nome, mimeType, buffer: await readFile(join(process.cwd(), "public", arquivo)) };
}

async function salvar(page: Page) {
  await janela(page).getByRole("button", { name: "Salvar" }).click();
  // A janela só fecha quando salvou; o aviso de uma gravação anterior ainda pode estar na tela. Com imagem nova,
  // salvar vai três vezes ao servidor (a licença, o envio e o cartão) e, no celular emulado com outro teste
  // rodando junto, passou dos 5 s de espera do expect.
  await expect(janela(page)).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByRole("status").filter({ hasText: "Perfil atualizado." })).toBeVisible();
}

test("imagens: importar, enquadrar, salvar, trocar e apagar", { tag: "@celular" }, async ({ page, isMobile }) => {
  // Cria a conta, envia três vezes e recarrega: num computador lento, passa dos 30 s.
  test.slow();
  const email = await criarContaConfirmada(page);
  const pasta = idDaConta(email);
  await page.goto("/perfil");
  await cartao(page).getByRole("button", { name: "Editar perfil" }).click();

  await test.step("um PDF com nome de JPG não abre, e nada muda", async () => {
    await janela(page).getByRole("tab", { name: "Avatar" }).click();
    await importar(page).setInputFiles({ name: "conta.jpg", mimeType: "image/jpeg", buffer: Buffer.from("%PDF-1.4\n%âãÏÓ\n1 0 obj\n<<>>\nendobj\n") });
    await expect(janela(page).getByRole("alert")).toHaveText("Não foi possível abrir esta imagem. Tente outra.");
    await expect(previa(page).locator("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
  });

  await test.step("a imagem do avatar entra na prévia, e as setas escolhem o pedaço", async () => {
    await importar(page).setInputFiles(await imagem("astralyze.png", "eu.png", "image/png"));
    await expect(janela(page).getByRole("radio", { name: "Sua imagem" })).toBeChecked();
    await expect(previa(page).locator("[data-avatar]")).toHaveAttribute("data-avatar", "imagem");
    const quadro = janela(page).getByRole("button", { name: "Posição da imagem: arraste ou use as setas" });
    await quadro.focus();
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(quadro.locator("img")).toHaveCSS("object-position", "58% 50%");
    await expect(previa(page).locator("[data-avatar] img")).toHaveCSS("object-position", "58% 50%");
  });

  await test.step("a do fundo também, com as linhas do cartão", async () => {
    await janela(page).getByRole("tab", { name: "Fundo" }).click();
    await importar(page).setInputFiles(await imagem("cartao/telhados.webp", "praia.webp", "image/webp"));
    await expect(previa(page).locator("[data-fundo]")).toHaveAttribute("data-fundo", "imagem");
    await esperarOEfeitoDaFita(page);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((violacao) => violacao.id)).toEqual([]);
  });

  let fundoAntigo = "";
  await test.step("salvar envia as cópias em JPG, e o cartão e a barra mostram o mesmo pedaço", async () => {
    await salvar(page);
    await expect(cartao(page).locator("[data-avatar] img")).toHaveAttribute("src", ENDERECO_DO_BALDE);
    await expect(cartao(page).locator("[data-avatar] img")).toHaveCSS("object-position", "58% 50%");
    await expect(cartao(page).locator("[data-fundo] img")).toHaveAttribute("src", ENDERECO_DO_BALDE);
    // A barra de cima só existe no computador.
    if (!isMobile) await expect(page.locator("header [data-avatar] img")).toHaveCSS("object-position", "58% 50%");
    const guardadas = imagensNaPasta(pasta);
    expect(guardadas.map(({ nome }) => nome.split("-")[0])).toEqual(["avatar", "fundo"]);
    expect(guardadas.map(({ tipo }) => tipo)).toEqual(["image/jpeg", "image/jpeg"]);
    fundoAntigo = guardadas[1].nome;
    await page.reload();
    await expect(cartao(page).locator("[data-fundo]")).toHaveAttribute("data-fundo", "imagem");
    await expect(cartao(page).locator("[data-avatar] img")).toHaveCSS("object-position", "58% 50%");
  });

  await test.step("trocar a imagem do fundo tira a antiga do balde", async () => {
    await cartao(page).getByRole("button", { name: "Editar perfil" }).click();
    await janela(page).getByRole("tab", { name: "Fundo" }).click();
    await importar(page).setInputFiles(await imagem("cartao/fita.webp", "serra.webp", "image/webp"));
    await salvar(page);
    const fundos = imagensNaPasta(pasta).filter(({ nome }) => nome.startsWith("fundo-"));
    expect(fundos).toHaveLength(1);
    expect(fundos[0].nome).not.toBe(fundoAntigo);
  });

  // Voltar a um desenho guarda a imagem nas opções: está no teste da janela e no do banco.
  await test.step("apagar a imagem do avatar a tira das opções e do balde", async () => {
    await cartao(page).getByRole("button", { name: "Editar perfil" }).click();
    await janela(page).getByRole("tab", { name: "Avatar" }).click();
    await janela(page).getByRole("button", { name: "Apagar imagem" }).click();
    await expect(previa(page).locator("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
    await expect(janela(page).getByRole("radio", { name: "Sua imagem" })).toHaveCount(0);
    await salvar(page);
    await expect(cartao(page).locator("[data-avatar]")).toHaveAttribute("data-avatar", "inicial");
    expect(imagensNaPasta(pasta).map(({ nome }) => nome.split("-")[0])).toEqual(["fundo"]);
  });
});

test("imagens: o arquivo dos dados leva as duas, e excluir a conta apaga a pasta", async ({ page }) => {
  // Cria a conta, envia, baixa e exclui: num computador lento, passa dos 30 s.
  test.slow();
  const email = await criarContaConfirmada(page);
  const pasta = idDaConta(email);
  await page.goto("/perfil");

  await test.step("o avatar e o fundo com imagem própria", async () => {
    await cartao(page).getByRole("button", { name: "Editar perfil" }).click();
    await janela(page).getByRole("tab", { name: "Avatar" }).click();
    await importar(page).setInputFiles(await imagem("astralyze.png", "eu.png", "image/png"));
    await janela(page).getByRole("tab", { name: "Fundo" }).click();
    await importar(page).setInputFiles(await imagem("cartao/telhados.webp", "praia.webp", "image/webp"));
    await salvar(page);
    expect(imagensNaPasta(pasta)).toHaveLength(2);
  });

  await test.step("o arquivo dos dados leva as duas, sem o caminho no balde", async () => {
    await page.getByRole("link", { name: /Mudar o e-mail ou a senha/ }).click();
    await expect(page).toHaveURL(/\/perfil\/conta$/);
    const baixando = page.waitForEvent("download");
    await page.getByRole("region", { name: "Meus dados" }).getByRole("button", { name: "Baixar meus dados" }).click();
    const texto = await readFile(await (await baixando).path(), "utf8");
    const emTexto = expect.stringMatching(/^data:image\/jpeg;base64,/);
    expect(JSON.parse(texto).conta).toMatchObject({
      avatar: "imagem",
      fundo: "imagem",
      imagem_do_avatar: { x: 50, y: 50, zoom: 1, imagem: emTexto },
      imagem_do_fundo: { x: 50, y: 50, zoom: 1, imagem: emTexto },
    });
    expect(texto).not.toContain(pasta);
  });

  await test.step("excluir a conta apaga a pasta dela no balde", async () => {
    await page.getByRole("button", { name: "Excluir minha conta" }).click();
    const excluir = page.getByRole("dialog", { name: "Excluir minha conta" });
    await excluir.getByLabel("Senha de agora").fill(SENHA_DE_TESTE);
    await excluir.getByLabel("Escreva EXCLUIR para confirmar").fill("excluir");
    await excluir.getByRole("button", { name: "Excluir para sempre" }).click();
    // Confere a senha, tira as imagens do balde (listar e apagar) e só então exclui a conta.
    await expect(page).toHaveURL(/\/entrar\?conta=excluida$/, { timeout: 15_000 });
    expect(imagensNaPasta(pasta)).toEqual([]);
  });
});
