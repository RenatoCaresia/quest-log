import { expect, test } from "@playwright/test";
import { contaComDuna, esperarGravar } from "./apoio/backlog";

test("ficha: copiar o link é um toque só, com o aviso @celular", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await contaComDuna(page);
  await page.goto("/backlog/ol-OL893415W");
  await page.getByRole("button", { name: "Copiar link", exact: true }).click();
  await expect(page.getByText("Link copiado.")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(new URL(await page.evaluate(() => navigator.clipboard.readText())).pathname).toBe("/obra/ol-OL893415W");
});

test("avaliação pública: só o que publiquei vai para o link, com o spoiler oculto @celular", async ({ page, browser }) => {
  await contaComDuna(page);
  await page.goto("/backlog/ol-OL893415W");
  const mural = page.getByRole("region", { name: "Avaliações", exact: true });
  await mural.getByRole("button", { name: "Escrever avaliação" }).click();
  const editor = page.getByRole("dialog", { name: "Escrever avaliação" });
  await editor.getByRole("button", { name: "4,5 de 5", exact: true }).click();
  const texto = "O deserto muda completamente depois dessa revelação.";
  await editor.getByRole("textbox").fill(texto);
  await editor.getByRole("checkbox", { name: "Contém spoiler" }).check();
  await esperarGravar(page, () => editor.getByRole("button", { name: "Publicar avaliação" }).click());
  await expect(editor).not.toBeVisible();
  // Outra conta pode ter publicado nesta mesma obra. A própria avaliação vem primeiro.
  const minha = mural.getByRole("article").first();
  await expect(minha.getByRole("button", { name: "Editar avaliação" })).toBeVisible();
  await minha.getByRole("button", { name: "Compartilhar avaliação" }).click();
  const link = await page.getByRole("textbox", { name: "Link público" }).inputValue();
  expect(new URL(link).pathname).toBe("/obra/ol-OL893415W");
  expect(new URL(link).searchParams.get("avaliacao")).toBeTruthy();

  const visitante = await browser.newPage({ viewport: page.viewportSize() });
  try {
    await visitante.goto(link);
    const conversa = visitante.getByRole("dialog");
    await expect(conversa.getByText(texto)).toHaveCount(0);
    await conversa.getByRole("button", { name: "Mostrar spoiler" }).click();
    await expect(conversa.getByText(texto)).toBeVisible();
    await expect(conversa.getByRole("img", { name: "4,5 de 5 estrelas", exact: true })).toBeVisible();
    await expect(conversa.getByRole("button", { name: "Entrar para comentar" })).toBeVisible();
    await expect(conversa.getByRole("button", { name: "Editar avaliação" })).toHaveCount(0);
    await expect(visitante.getByText("Meu diário", { exact: true })).toHaveCount(0);
  } finally {
    await visitante.close();
  }
});
