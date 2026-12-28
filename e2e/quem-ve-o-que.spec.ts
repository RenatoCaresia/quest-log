import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { contaComDuna, esperarGravar, esperarOEfeitoDaFita } from "./apoio/backlog";
import { esperarResponder } from "./apoio/conta";

// Regra "sei quem vê o quê" em docs/features/ql-12-minha-conta.feature.

const OBRA = "ol-OL893415W";
const OPINIAO = "A areia conta a história inteira.";

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}

test("quem vê o quê: antes de publicar, em Minha conta e igual ao que o visitante recebe @celular", async ({ page, browser }, testInfo) => {
  test.slow();
  await contaComDuna(page);
  const quem = page.getByRole("region", { name: "Quem vê o quê" });
  const cartaoPublico = page.getByRole("dialog", { name: "Seu cartão público" });
  // No celular, ela sai do cartão e fica embaixo. Nunca aparece duas vezes.
  const biografia = cartaoPublico.getByText("Ficção científica e café.").filter({ visible: true });

  await test.step("um cartão com nome, @ e biografia", async () => {
    await page.goto("/perfil");
    await page.getByRole("button", { name: "Editar perfil" }).click();
    const edicao = page.getByRole("dialog", { name: "Editar perfil" });
    await edicao.getByLabel("Nome", { exact: true }).fill("Marina");
    await edicao.getByLabel("Nome de usuário").fill("e2e_" + Math.random().toString(36).slice(2, 12));
    await edicao.getByLabel("Biografia").fill("Ficção científica e café.");
    await edicao.getByRole("button", { name: "Salvar" }).click();
    await expect(page.getByRole("status").filter({ hasText: "Perfil atualizado." })).toBeVisible();
  });

  await test.step("sem nada publicado, nada está aberto", async () => {
    await page.goto("/perfil/conta");
    await expect(quem).toContainText("Nada ainda.");
    await expect(quem).toContainText("O seu cartão e a sua atividade: obras iniciadas e concluídas, notas, quests, níveis e favoritos.");
    await expect(quem.getByRole("button", { name: /O que publiquei/ })).toHaveCount(0);
    await semViolacoes(page);
  });

  let previa = "";
  await test.step("ao escrever, vejo quem lê e o meu cartão, sem perder o texto", async () => {
    await page.goto("/backlog/" + OBRA);
    await esperarResponder(page, ".ql-avaliacoes .create");
    await page.getByRole("button", { name: "Escrever avaliação" }).click();
    const editor = page.getByRole("dialog", { name: "Escrever avaliação" });
    await editor.getByRole("textbox").fill(OPINIAO);
    await expect(editor.getByRole("region", { name: "Quem vê o quê" }).getByRole("listitem")).toHaveText([/^Qualquer pessoa, mesmo sem conta/, /^Seus amigos/, /^Só você/]);
    // No computador, a janela é mais baixa e já rolava antes.
    if (testInfo.project.name === "celular") await expect(editor.getByRole("button", { name: "Publicar avaliação" })).toBeInViewport({ ratio: 0.9 });
    await editor.getByRole("button", { name: "Ver meu cartão" }).click();
    await expect(biografia).toHaveCount(1);
    previa = await cartaoPublico.getByRole("region", { name: "Prévia do cartão" }).innerText();
    expect(previa).toContain("Marina");
    await semViolacoes(page);
    await page.keyboard.press("Escape");
    await expect(cartaoPublico).toHaveCount(0);
    await expect(editor.getByRole("textbox")).toHaveValue(OPINIAO);
    await esperarGravar(page, () => editor.getByRole("button", { name: "Publicar avaliação" }).click());
    await expect(editor).toHaveCount(0);
  });

  await test.step("Minha conta lista o que publiquei e leva até lá", async () => {
    await page.goto("/perfil/conta");
    await expect(quem).toContainText("As avaliações e os comentários que você publicou, e o seu cartão.");
    await quem.getByRole("button", { name: "Ver meu cartão público" }).click();
    await expect(biografia).toHaveCount(1);
    await cartaoPublico.getByRole("button", { name: "Fechar" }).click();
    await quem.getByRole("button", { name: "O que publiquei (1)" }).click();
    await page.getByRole("dialog", { name: "O que publiquei" }).getByRole("link", { name: /Duna.*Avaliação/ }).click();
    await expect(page).toHaveURL(new RegExp("/obra/" + OBRA + "\\?avaliacao="));
    await expect(page.getByRole("dialog").getByText(OPINIAO)).toBeVisible();
    await expect(page.getByRole("dialog").getByRole("button", { name: "Editar avaliação" })).toBeVisible();
  });

  await test.step("o visitante recebe o mesmo cartão da prévia", async () => {
    const visitante = await browser.newPage({ viewport: page.viewportSize() });
    try {
      await visitante.goto(page.url());
      await visitante.getByRole("dialog").getByRole("button", { name: /Marina/ }).first().click();
      const perfil = visitante.getByRole("dialog", { name: "Perfil público" });
      expect(await perfil.getByRole("region", { name: "Prévia do cartão" }).innerText()).toBe(previa);
    } finally {
      await visitante.close();
    }
  });

  await test.step("apagar e voltar: Minha conta já está em dia", async () => {
    const conversa = page.getByRole("dialog");
    await conversa.getByRole("button", { name: "Opções da avaliação" }).click();
    await page.getByRole("button", { name: "Excluir avaliação" }).click();
    await esperarGravar(page, () => page.getByRole("button", { name: "Confirmar exclusão" }).click());
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.goBack();
    await expect(page).toHaveURL(/\/perfil\/conta$/);
    await expect(quem).toContainText("Nada ainda.");
    await expect(page.getByRole("button", { name: /O que publiquei/ })).toHaveCount(0);
  });

  await test.step("mudar a Privacidade e voltar: a parte dos amigos acompanha", async () => {
    await quem.getByRole("link", { name: "Mudar o que os amigos veem" }).click();
    const notas = page.getByRole("checkbox", { name: "Notas", exact: true });
    // A caixa só muda depois de o servidor confirmar.
    await esperarGravar(page, () => notas.click());
    await expect(notas).not.toBeChecked();
    await expect(notas).toBeEnabled();
    await page.goBack();
    await expect(page).toHaveURL(/\/perfil\/conta$/);
    await expect(quem).toContainText("O seu cartão e a sua atividade: obras iniciadas e concluídas, quests, níveis e favoritos.");
  });
});
