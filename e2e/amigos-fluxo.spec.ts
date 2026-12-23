import { expect, test, type Page } from "@playwright/test";
import { contaComDuna, esperarGravar, esperarOEfeitoDaFita, mudarStatusPara } from "./apoio/backlog";
import { criarContaConfirmada, preencherEEnviar, sair } from "./apoio/conta";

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
  test.setTimeout(180_000);
  const outra = await browser.newContext();
  try {
    // Arrange: contas e vínculos reais no banco local do CI. Somente a fonte de livros é simulada.
    const amiga = await outra.newPage();
    await amiga.bringToFront();
    amiga.setDefaultTimeout(15_000);
    page.setDefaultTimeout(15_000);
    const email = await criarContaConfirmada(page);
    const meuUsuario = await escolherUsuario(page);
    await contaComDuna(amiga);
    const usuarioAmiga = await escolherUsuario(amiga);
    await amiga.goto("/inicio/amigos");
    await amiga.getByRole("button", { name: "Adicionar amigos", exact: true }).click();
    const busca = amiga.getByRole("dialog", { name: "Adicionar amigos" });
    await busca.getByRole("searchbox").fill("@" + meuUsuario.slice(0, -2));
    await busca.getByRole("button", { name: /^Adicionar (?!amigos)/ }).click();
    await expect(busca.getByRole("button", { name: /^Cancelar pedido/ })).toHaveCount(1);
    await busca.getByRole("button", { name: /^Ver / }).click();
    const pendente = amiga.getByRole("dialog", { name: "Pessoa", exact: true });
    await expect(pendente.getByRole("button", { name: "Cancelar pedido" })).toBeVisible();
    await expect(pendente.getByRole("region", { name: "Prévia do cartão" })).toHaveCount(0);

    // Cancelar pela ficha e abrir um convite real também exercita a volta após entrar.
    await pendente.getByRole("button", { name: "Cancelar pedido" }).click();
    await expect(pendente.getByRole("button", { name: /^Adicionar / })).toBeVisible();
    await amiga.goto("/inicio/amigos");
    await amiga.getByRole("button", { name: /^Adicionar amigos/ }).click();
    await busca.getByRole("button", { name: /Convidar amigos/ }).click();
    const convite = amiga.getByRole("dialog", { name: "Convidar amigos" });
    await expect(convite.getByText("@" + usuarioAmiga, { exact: true })).toBeVisible();
    await expect(convite.locator("svg title")).toHaveText("Convite de @" + usuarioAmiga);
    await outra.grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(amiga.url()).origin });
    await convite.getByRole("button", { name: "Copiar link" }).click();
    await expect(convite.getByText("Link copiado")).toBeVisible();
    const link = await amiga.evaluate(() => navigator.clipboard.readText());
    expect(link.startsWith(new URL("/inicio/amigos/convite/", amiga.url()).href)).toBeTruthy();
    expect(new URL(link).pathname).toMatch(/\/convite\/[a-f0-9-]{36}$/);
    await page.bringToFront();
    await sair(page);
    await page.waitForURL(/\/entrar$/);
    await page.goto(link);
    await expect(page).toHaveURL(/\/entrar\?proximo=/);
    await preencherEEnviar(page, email, "Entrar");
    const receber = page.getByRole("dialog", { name: "Convite", exact: true });
    await expect(receber.getByRole("button", { name: "Enviar pedido" })).toBeVisible();
    await expect(receber.getByText("@" + usuarioAmiga, { exact: true })).toBeVisible();
    await receber.getByRole("button", { name: "Enviar pedido" }).click();
    await receber.getByRole("button", { name: "Cancelar pedido" }).click();
    await expect(receber.getByRole("button", { name: "Enviar pedido" })).toBeVisible();
    // Sem vínculo, a outra pessoa ainda pode pedir pelo @.
    await amiga.goto("/inicio/amigos");
    await amiga.getByRole("button", { name: /^Adicionar amigos/ }).click();
    await busca.getByRole("searchbox").fill("@" + meuUsuario);
    await busca.getByRole("button", { name: /^Adicionar (?!amigos)/ }).click();
    await expect(busca.getByRole("button", { name: /^Cancelar pedido/ })).toBeVisible();

    // Act: aceitar e só depois iniciar o livro.
    await page.goto("/inicio/amigos");
    await page.getByRole("button", { name: /^Adicionar amigos/ }).click();
    const pessoas = page.getByRole("dialog", { name: "Adicionar amigos" });
    await pessoas.getByRole("button", { name: /^Pedidos/ }).click();
    await pessoas.getByRole("button", { name: /^Aceitar/ }).click();
    await expect(pessoas.getByRole("button", { name: /Amigos\s*1/ })).toBeVisible();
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
    const conversa = page.getByRole("dialog", { name: "Conversa", exact: true });
    const campo = conversa.getByRole("textbox");
    await campo.fill("A última página.");
    await conversa.getByRole("checkbox").check();
    if (isMobile) {
      // O navegador que encolhe a janela ao abrir o teclado.
      await page.setViewportSize({ width: 360, height: 424 });
      await campo.focus();
    }
    const enviar = conversa.getByRole("button", { name: "Enviar comentário" });
    if (isMobile) await enviar.tap();
    else await enviar.click();
    await expect(conversa.getByRole("button", { name: "Mostrar spoiler" })).toBeVisible();
    await expect(conversa.getByText("A última página.")).toHaveCount(0);
    await conversa.getByRole("button", { name: "Mostrar spoiler" }).click();
    await expect(conversa.getByText("A última página.")).toBeVisible();
    await expect(conversa.getByText("Você", { exact: true })).toBeVisible();
    if (isMobile) await page.setViewportSize({ width: 360, height: 740 });
    await conversa.getByRole("button", { name: "Fechar", exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await esperarGravar(page, () => post.getByRole("button", { name: "Adicionar", exact: true }).click(), "ol-OL893415W");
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

    // O sino da autora recebe a atividade, sem vazar o spoiler no resumo.
    await amiga.goto("/inicio/amigos");
    await amiga.getByRole("button", { name: /^Notificações,/ }).click();
    const sino = amiga.getByRole("dialog", { name: "Notificações" });
    await sino.getByRole("button", { name: "Marcar todas como lidas" }).click();
    await expect(sino.getByRole("button", { name: "Tudo lido" })).toBeVisible();
    await sino.getByRole("button", { name: "Conversas" }).click();
    await sino.getByRole("button").filter({ hasText: "Comentário com spoiler" }).click();
    const resposta = amiga.getByRole("dialog", { name: "Conversa", exact: true });
    await resposta.getByRole("button", { name: "Responder", exact: true }).click();
    await expect(resposta.getByRole("checkbox")).toBeChecked();
    await resposta.getByRole("textbox").fill("Também gostei!");
    await resposta.getByRole("button", { name: "Enviar comentário" }).click();
    await expect(resposta.getByRole("button", { name: "Excluir", exact: true })).toBeVisible();
    await page.reload();
    await page.getByRole("button", { name: /^Notificações,/ }).click();
    const central = page.getByRole("dialog", { name: "Notificações" });
    await expect(central.getByText("Também gostei!")).toHaveCount(0);
    await central.getByRole("button").filter({ hasText: "respondeu a você" }).click();
    await expect(conversa.getByText("Em resposta a você")).toBeVisible();
    await conversa.getByRole("button", { name: "Silenciar", exact: true }).click();
    await expect(conversa.getByRole("button", { name: "Reativar avisos" })).toBeVisible();

    // A mesma obra, criada pela ficha. Só o grupo aceito pode conversar e contribuir.
    await amiga.goto("/backlog/ol-OL893415W");
    await amiga.getByRole("link", { name: "Criar quest com amigos" }).click();
    const criar = amiga.getByRole("dialog", { name: "Nova quest" });
    await criar.getByLabel("Nome da quest").fill("Areias de Arrakis");
    await criar.getByRole("button", { name: "Convidar @" + meuUsuario, exact: true }).click();
    await criar.getByRole("button", { name: "Enviar convites" }).click();
    await expect(amiga.getByRole("button", { name: "Iniciar quest" })).toBeDisabled();

    await page.goto("/inicio/amigos");
    await page.getByRole("button", { name: /^Notificações,/ }).click();
    await central.getByRole("button").filter({ hasText: "Areias de Arrakis" }).click();
    await page.getByRole("button", { name: "Aceitar convite" }).click();
    await expect(page.getByRole("button", { name: "Conversa do grupo" })).toBeVisible();
    await amiga.goto("/quests/conjunto");
    await amiga.getByRole("button", { name: "Abrir Areias de Arrakis" }).click();
    await amiga.getByRole("button", { name: "Iniciar quest" }).click();
    await expect(amiga.getByRole("button", { name: "Sair da quest" })).toBeVisible();
    await amiga.getByRole("button", { name: "Conversa do grupo" }).click();
    await amiga.getByRole("textbox", { name: "Mensagem", exact: true }).fill("O destino de Paul");
    await amiga.getByLabel("Contém spoiler").check();
    await amiga.getByRole("button", { name: "Enviar mensagem" }).click();
    await expect(amiga.getByRole("button", { name: "Mostrar spoiler" })).toBeVisible();
    await page.goto("/quests/conjunto");
    const abrirQuest = page.getByRole("button", { name: "Abrir Areias de Arrakis" });
    await abrirQuest.click();
    await page.getByRole("button", { name: "Conversa do grupo" }).click();
    await expect(page.getByText("O destino de Paul")).toHaveCount(0);
    await page.getByRole("button", { name: "Mostrar spoiler" }).click();
    await expect(page.getByText("O destino de Paul")).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  } finally {
    await outra.close();
  }
});
