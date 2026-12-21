import { readFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { contaComOsItens, esperarOEfeitoDaFita } from "./apoio/backlog";
import { criarContaConfirmada, emailNovo, esperarResponder, preencherEEnviar, sair, SENHA_DE_TESTE } from "./apoio/conta";
import { esvaziarACaixa, linkDoEmail } from "./apoio/mailpit";

// Minha conta (QL-12), docs/features/ql-12-minha-conta.feature: trocar o e-mail e a senha, baixar os
// dados e excluir, com o Auth e o banco de verdade.

/** Do Perfil para a conta, como uma pessoa faria. */
async function abrirAConta(page: Page) {
  await page.goto("/perfil");
  await page.getByRole("link", { name: /Mudar o nome, o avatar/ }).click();
  await expect(page).toHaveURL(/\/perfil\/conta$/);
  await expect(page.getByRole("button", { name: "Excluir minha conta" })).toBeVisible();
}

const alerta = (page: Page, texto: string) => page.getByRole("alert").filter({ hasText: texto });

/** A mesma conta aberta em outro aparelho. */
async function outroAparelho(browser: Browser, email: string) {
  const contexto = await browser.newContext();
  const pagina = await contexto.newPage();
  await pagina.goto("/entrar");
  await preencherEEnviar(pagina, email, "Entrar");
  await expect(pagina).toHaveURL(/\/(inicio|primeiro-acesso)$/);
  return pagina;
}

test("minha conta: o e-mail só muda depois dos dois links", async ({ page }) => {
  // O caminho inteiro, com os e-mails e a entrada de novo: num computador lento, chega perto dos 30 s.
  test.slow();
  const antigo = await criarContaConfirmada(page);
  const novo = emailNovo();
  await abrirAConta(page);

  await test.step("pedir a troca, com a senha de agora", async () => {
    await page.getByRole("button", { name: "Trocar e-mail" }).click();
    const janela = page.getByRole("dialog", { name: "Trocar e-mail" });
    await janela.getByLabel("E-mail novo").fill(novo);
    await janela.getByLabel("Senha de agora").fill("não-é-esta");
    await janela.getByRole("button", { name: "Mandar os links" }).click();
    await expect(alerta(page, "A senha de agora não confere.")).toBeVisible();
    await janela.getByLabel("Senha de agora").fill(SENHA_DE_TESTE);
    await janela.getByRole("button", { name: "Mandar os links" }).click();
    await expect(janela).toBeHidden();
    await expect(page.getByRole("status").filter({ hasText: `mandamos um link para ${novo} e outro para ${antigo}` })).toBeVisible();
  });

  await test.step("o primeiro link não muda nada ainda", async () => {
    await page.goto(await linkDoEmail(novo, "email_change"));
    await expect(page).toHaveURL(/\/perfil\/conta\?email=falta-um/);
    await expect(alerta(page, "Falta abrir o que mandamos para o outro e-mail")).toBeVisible();
    await expect(page.getByRole("region", { name: "E-mail" }).getByText(antigo).first()).toBeVisible();
  });

  await test.step("o segundo troca", async () => {
    await page.goto(await linkDoEmail(antigo, "email_change"));
    await expect(page).toHaveURL(/\/perfil\/conta\?email=trocado/);
    await expect(alerta(page, `o seu e-mail agora é ${novo}`)).toBeVisible();
  });

  await test.step("o novo entra, e o antigo não", async () => {
    await sair(page);
    await expect(page).toHaveURL(/\/entrar$/);
    await preencherEEnviar(page, antigo, "Entrar");
    await expect(alerta(page, "E-mail ou senha incorretos.")).toBeVisible();
    await preencherEEnviar(page, novo, "Entrar");
    await expect(page).toHaveURL(/\/(inicio|primeiro-acesso)$/);
  });
});

test("minha conta: trocar a senha tira os outros aparelhos", async ({ page, browser }) => {
  // O caminho inteiro, com os e-mails e a entrada de novo: num computador lento, chega perto dos 30 s.
  test.slow();
  const email = await criarContaConfirmada(page);
  const celular = await outroAparelho(browser, email);
  await abrirAConta(page);

  await page.getByRole("button", { name: "Trocar senha" }).click();
  const janela = page.getByRole("dialog", { name: "Trocar senha" });
  await janela.getByLabel("Senha de agora").fill(SENHA_DE_TESTE);
  await janela.getByLabel("Senha nova").fill("curta");
  await janela.getByRole("button", { name: "Trocar senha" }).click();
  await expect(alerta(page, "A senha precisa ter pelo menos 8 caracteres.")).toBeVisible();
  await janela.getByLabel("Senha nova").fill("outra-senha-e2e");
  await janela.getByRole("button", { name: "Trocar senha" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Senha trocada." })).toBeVisible();

  // Este aparelho continua na conta.
  await page.reload();
  await esperarResponder(page, ".linha-da-busca, .partes-da-conta button");
  await expect(page).toHaveURL(/\/perfil\/conta$/);
  await expect(page.getByRole("button", { name: "Trocar senha" })).toBeVisible();

  // O outro pede para entrar quando o app abre de novo.
  await celular.goto("/perfil");
  await expect(celular).toHaveURL(/\/entrar\?proximo=%2Fperfil$/);
  await celular.context().close();
});

test("minha conta: o nome e o avatar aparecem na barra e no Perfil", { tag: "@celular" }, async ({ page, isMobile }) => {
  // Entra, grava três vezes e recarrega: num computador lento, chega perto dos 30 s.
  test.slow();
  await criarContaConfirmada(page);
  await abrirAConta(page);
  await esperarResponder(page, ".opcao-de-avatar input");
  // A barra de cima só existe no computador. No celular, quem mostra é o Perfil.
  const naBarra = page.locator("header .avatar-da-conta");
  const noPerfil = page.locator(".quem-entrou .avatar-da-conta").filter({ visible: true });
  const campo = page.getByLabel("Seu nome");
  const salvar = page.getByRole("button", { name: "Salvar nome" });

  await test.step("41 caracteres não entram", async () => {
    await campo.fill("a".repeat(41));
    await salvar.click();
    await expect(alerta(page, "O nome tem no máximo 40 caracteres.")).toBeVisible();
  });

  await test.step("o nome salvo muda a inicial da barra", async () => {
    await campo.fill(" Zélia ");
    await salvar.click();
    await expect(page.getByRole("status").filter({ hasText: "Nome salvo." })).toBeVisible();
    await expect(campo).toHaveValue("Zélia");
    if (!isMobile) await expect(naBarra).toHaveText("Z");
  });

  await test.step("o desenho aparece na hora e continua depois de gravar", async () => {
    const gravou = page.waitForResponse((resposta) => resposta.request().method() === "POST");
    await page.getByRole("radio", { name: "Claquete" }).click();
    if (!isMobile) await expect(naBarra).toHaveAttribute("data-avatar", "claquete");
    await gravou;
    await esperarOEfeitoDaFita(page);
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
    await page.getByRole("link", { name: "Perfil", exact: true }).and(page.locator(".voltar-ao-backlog")).click();
    await expect(page.getByText("Zélia", { exact: true })).toBeVisible();
    await expect(noPerfil).toHaveAttribute("data-avatar", "claquete");
    await page.reload();
    await expect(noPerfil).toHaveAttribute("data-avatar", "claquete");
  });

  await test.step("usar a inicial volta para a letra", async () => {
    await abrirAConta(page);
    await esperarResponder(page, ".opcao-de-avatar input");
    const gravou = page.waitForResponse((resposta) => resposta.request().method() === "POST");
    await page.getByRole("radio", { name: "Usar a inicial" }).click();
    await gravou;
    await page.goto("/perfil");
    await expect(noPerfil).toHaveText("Z");
  });
});

const DUNA = { id: "ol-OL893415W", midia: "livro" as const, titulo: "Duna", tituloOriginal: null, ano: 1965, autoria: "Frank Herbert", capa: null, nota: null };

test("minha conta: baixar os dados e excluir tudo", async ({ page, browser }) => {
  // O caminho inteiro, com os e-mails e a entrada de novo: num computador lento, chega perto dos 30 s.
  test.slow();
  const email = await contaComOsItens(page, [DUNA]);
  await page.goto("/primeiro-acesso");
  await page.getByRole("button", { name: /Agora não|Continuar depois|Ir para o Início/ }).or(page.getByRole("link", { name: "Ir para o Início" })).first().click();
  const celular = await outroAparelho(browser, email);
  await abrirAConta(page);

  await test.step("o arquivo tem o e-mail e o backlog", async () => {
    const baixando = page.waitForEvent("download");
    await page.getByRole("region", { name: "Meus dados" }).getByRole("button", { name: "Baixar meus dados" }).click();
    const baixado = await baixando;
    expect(baixado.suggestedFilename()).toMatch(/^quest-log-meus-dados-\d{4}-\d{2}-\d{2}\.json$/);
    const texto = await readFile(await baixado.path(), "utf8");
    expect(JSON.parse(texto)).toMatchObject({ conta: { email }, titulos: [{ titulo: "Duna", status: "quero" }] });
    expect(texto).not.toMatch(/conquista/i);
    await expect(page.getByRole("status").filter({ hasText: "Arquivo baixado." })).toBeVisible();
  });

  await test.step("sem conexão, avisa", async () => {
    await page.route("**/api/meus-dados", (rota) => rota.abort());
    await page.getByRole("region", { name: "Meus dados" }).getByRole("button", { name: "Baixar meus dados" }).click();
    await expect(alerta(page, "Não deu para baixar agora. Tente de novo.")).toBeVisible();
  });

  const abrir = page.getByRole("button", { name: "Excluir minha conta" });
  const janela = page.getByRole("dialog", { name: "Excluir minha conta" });

  await test.step("a janela diz o que se perde, e o Esc desiste", async () => {
    await abrir.click();
    await expect(janela.getByRole("listitem").first()).toHaveText("1 título do seu backlog, com o status, a nota e o progresso");
    await esperarOEfeitoDaFita(page);
    expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(janela).toBeHidden();
    await expect(abrir).toBeFocused();
  });

  await test.step("a senha errada não apaga nada", async () => {
    await abrir.click();
    await janela.getByLabel("Senha de agora").fill("não-é-esta");
    await expect(janela.getByRole("button", { name: "Excluir para sempre" })).toBeDisabled();
    await janela.getByLabel("Escreva EXCLUIR para confirmar").fill("excluir");
    await janela.getByRole("button", { name: "Excluir para sempre" }).click();
    await expect(alerta(page, "A senha de agora não confere.")).toBeVisible();
  });

  await test.step("a certa exclui e leva para a tela de entrar", async () => {
    await janela.getByLabel("Senha de agora").fill(SENHA_DE_TESTE);
    await janela.getByRole("button", { name: "Excluir para sempre" }).click();
    await expect(page).toHaveURL(/\/entrar\?conta=excluida$/);
    await expect(alerta(page, "Sua conta foi excluída.")).toBeVisible();
    await preencherEEnviar(page, email, "Entrar");
    await expect(alerta(page, "E-mail ou senha incorretos.")).toBeVisible();
  });

  await test.step("o outro aparelho sai da conta quando o app abre de novo", async () => {
    await celular.goto("/backlog");
    await expect(celular).toHaveURL(/\/entrar\?proximo=%2Fbacklog$/);
    await celular.context().close();
  });

  await test.step("o mesmo e-mail começa do zero", async () => {
    await esvaziarACaixa(email);
    await criarContaConfirmada(page, email, { primeiroAcesso: "ficar" });
  });
});

test("minha conta: a página sem violações de acessibilidade, com um lugar só marcado na barra", { tag: "@celular" }, async ({ page, isMobile }) => {
  await criarContaConfirmada(page);
  await abrirAConta(page);
  // No computador, o Perfil é o nível no canto, que não faz parte da estante: nenhuma opção fica marcada.
  await expect(page.locator("nav [aria-current=page]").filter({ visible: true })).toHaveText(isMobile ? [/Perfil/i] : []);
  await expect(page.locator(".esqueleto").filter({ visible: true })).toHaveCount(0);
  await esperarOEfeitoDaFita(page);
  expect((await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
});
