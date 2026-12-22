import { expect, test, type Page } from "@playwright/test";
import { contaComDuna, esperarGravar, esperarOEfeitoDaFita, mudarStatusPara } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

async function escolherUsuario(page: Page) {
  const usuario = "ql_" + Math.random().toString(36).slice(2, 13);
  await page.goto("/perfil");
  await page.getByRole("region", { name: "Cartão de identidade" }).getByRole("button", { name: "Editar perfil" }).click();
  const editar = page.getByRole("dialog", { name: "Editar perfil" });
  await editar.getByLabel("Nome de usuário").fill(usuario);
  await editar.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Perfil atualizado." })).toBeVisible();
  return usuario;
}

test("amigos: aceite, atividade nova, spoiler e obra no meu backlog", { tag: "@celular" }, async ({ page, browser, isMobile }) => {
  test.setTimeout(120_000);
  const outra = await browser.newContext();
  try {
    // Arrange: contas e vínculos reais no banco local do CI. Somente a fonte de livros é simulada.
    const amiga = await outra.newPage();
    await criarContaConfirmada(page);
    const meuUsuario = await escolherUsuario(page);
    await contaComDuna(amiga);
    await escolherUsuario(amiga);
    await amiga.goto("/inicio/amigos");
    await amiga.getByRole("button", { name: "Pessoas", exact: true }).click();
    const busca = amiga.getByRole("dialog", { name: "Pessoas" });
    await busca.getByRole("searchbox").fill("@" + meuUsuario);
    await busca.getByRole("button", { name: "Buscar", exact: true }).click();
    await busca.getByRole("button", { name: "Adicionar", exact: true }).click();
    await expect(busca.getByRole("button", { name: "Cancelar pedido" })).toHaveCount(1);
    await busca.getByRole("button", { name: "@" + meuUsuario, exact: true }).click();
    const pendente = amiga.getByRole("dialog", { name: "Perfil", exact: true });
    await expect(pendente.getByRole("button", { name: "Cancelar pedido" })).toBeVisible();
    await expect(pendente.getByRole("region", { name: "Prévia do cartão" })).toHaveCount(0);

    // Act: aceitar e só depois iniciar o livro.
    await page.goto("/inicio/amigos");
    await page.getByRole("button", { name: /^Pessoas/ }).click();
    const pessoas = page.getByRole("dialog", { name: "Pessoas" });
    await pessoas.getByRole("button", { name: /^Aceitar/ }).click();
    await expect(pessoas.getByText("Amigos", { exact: true })).toBeVisible();
    await pessoas.getByRole("button", { name: "Fechar", exact: true }).click();
    await amiga.goto("/backlog/ol-OL893415W");
    await esperarGravar(amiga, () => mudarStatusPara(amiga, "Lendo"));
    await page.reload();

    // Assert: a atividade é interativa e a nota pessoal não é copiada do autor.
    const post = page.getByRole("article").filter({ hasText: "Duna" });
    await expect(post).toBeVisible();
    await esperarOEfeitoDaFita(page);
    if (isMobile) await page.setViewportSize({ width: 360, height: 740 });
    const abrir = post.getByRole("button", { name: "Comentar", exact: true });
    if (isMobile) await abrir.tap();
    else await abrir.click();
    const campo = post.getByRole("textbox");
    await campo.fill("A última página.");
    await post.getByRole("checkbox").check();
    if (isMobile) {
      // O navegador que encolhe a janela ao abrir o teclado.
      await page.setViewportSize({ width: 360, height: 424 });
      await campo.focus();
    }
    const enviar = post.getByRole("button", { name: "Comentar", exact: true }).last();
    if (isMobile) await enviar.tap();
    else await enviar.click();
    await expect(post.getByRole("button", { name: "Mostrar spoiler" })).toBeVisible();
    await expect(post.getByText("A última página.")).toHaveCount(0);
    await post.getByRole("button", { name: "Mostrar spoiler" }).click();
    await expect(post.getByText("A última página.")).toBeVisible();
    await expect(post.getByText("Você", { exact: true })).toBeVisible();
    if (isMobile) await page.setViewportSize({ width: 360, height: 740 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await esperarGravar(page, () => post.getByRole("button", { name: "Adicionar", exact: true }).click());
    await page.reload();
    await expect(post.getByRole("link", { name: "Na lista" })).toHaveAttribute("href", "/backlog/ol-OL893415W?de=amigos");
    await expect(post.getByRole("button", { name: "1 comentário" })).toBeVisible();
    // O Perfil tem sua própria volta. Uma ficha aberta pelo feed volta para Amigos.
    await post.getByRole("link", { name: "Na lista" }).click();
    await expect(page).toHaveURL(/\/backlog\/ol-OL893415W\?de=amigos$/);
    const voltar = page.getByRole("link", { name: "Amigos", exact: true });
    await expect(voltar).toHaveAttribute("href", "/inicio/amigos");
    await voltar.click();
    await expect(page).toHaveURL(/\/inicio\/amigos$/);
    await expect(post.getByRole("button", { name: "1 comentário" })).toBeVisible();
  } finally {
    await outra.close();
  }
});
