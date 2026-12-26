import { expect, test } from "@playwright/test";
import { esperarResponder } from "./apoio/conta";
import { contaComDuna, esperarGravar } from "./apoio/backlog";

/** O que um aplicativo de conversa lê para montar a prévia: só a cabeça da página, sem JavaScript. */
const WHATSAPP = { "user-agent": "WhatsApp/2.23.20.0" };
const cabecaDe = (html: string) => html.slice(0, html.indexOf("</head>"));

// "o link diz qual é a obra", em docs/features/ql-09-compartilhar.feature.
test("link da obra: quem recebe vê o título e a imagem, sem entrar", async ({ request }) => {
  const cabeca = cabecaDe(await (await request.get("/obra/tmdb-filme-603", { headers: WHATSAPP })).text());
  expect(cabeca).toContain('<meta property="og:title" content="Matrix (1999)"/>');
  expect(cabeca).toContain('<meta property="og:description" content="Filme. Veja as avaliações');

  const { pathname, search } = new URL(cabeca.match(/<meta property="og:image" content="([^"]+)"/)![1]);
  const imagem = await request.get(pathname + search);
  expect(imagem.status()).toBe(200);
  expect(imagem.headers()["content-type"]).toBe("image/png");
  // As medidas ficam no começo do PNG.
  const png = await imagem.body();
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([1200, 630]);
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
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Continuar escrevendo" }).click();
  await expect(editor.getByRole("textbox")).toHaveValue(texto);
  await page.reload();
  await esperarResponder(page, ".ql-avaliacoes .create");
  await mural.getByRole("button", { name: "Escrever avaliação" }).click();
  await expect(editor.getByRole("textbox")).toHaveValue(texto);
  await expect(editor.getByRole("checkbox", { name: "Contém spoiler" })).toBeChecked();
  await esperarGravar(page, () => editor.getByRole("button", { name: "Publicar avaliação" }).click());
  await expect(editor).not.toBeVisible();
  // Outra conta pode ter publicado nesta mesma obra. A própria avaliação vem primeiro.
  const minha = mural.getByRole("article").first();
  await expect(minha.getByRole("button", { name: "Editar avaliação" })).toBeVisible();
  await minha.getByRole("button", { name: "Compartilhar avaliação" }).click();
  const link = await page.getByRole("textbox", { name: "Link público" }).inputValue();
  expect(new URL(link).pathname).toBe("/obra/ol-OL893415W");
  expect(new URL(link).searchParams.get("avaliacao")).toBeTruthy();

  // A prévia do link não leva nada da avaliação (QL-09).
  const recebido = await page.request.get(link, { headers: WHATSAPP });
  expect(cabecaDe(await recebido.text())).not.toMatch(/deserto|revelação|4,5/);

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
