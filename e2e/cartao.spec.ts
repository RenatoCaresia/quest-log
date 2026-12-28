import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { esperarOEfeitoDaFita } from "./apoio/backlog";
import { criarContaConfirmada } from "./apoio/conta";

// O cartão de identidade do Perfil (QL-13): docs/features/ql-13-perfil.feature, fatia 1. Grava no Supabase
// local, de verdade.

const cartao = (page: Page) => page.getByRole("region", { name: "Cartão de identidade" });
const janela = (page: Page) => page.getByRole("dialog", { name: "Editar perfil" });
const previa = (page: Page) => janela(page).getByRole("region", { name: "Prévia do cartão" });
/** Uma opção de "Editar perfil", pelo nome escrito embaixo dela. */
const opcao = (page: Page, nome: string) => janela(page).getByText(nome, { exact: true });

/** Um nome de usuário que nenhum outro teste usou: o banco é o mesmo para todos. */
const usuarioNovo = () => `e2e_${Math.random().toString(36).slice(2, 12)}`;

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((violacao) => violacao.id)).toEqual([]);
}

async function salvar(page: Page) {
  await janela(page).getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Perfil atualizado." })).toBeVisible();
  await expect(janela(page)).toHaveCount(0);
}

test("cartão: de quem acabou de chegar, editado com a prévia, salvo de uma vez e na barra também", { tag: "@celular" }, async ({ page, isMobile }) => {
  // Cria a conta, grava e recarrega: num computador lento, chega perto dos 30 s.
  test.slow();
  await criarContaConfirmada(page);
  const usuario = usuarioNovo();
  await page.goto("/perfil");

  await test.step("o cartão de quem acabou de chegar", async () => {
    await expect(page.getByRole("heading", { level: 1, name: "Seu perfil" })).toBeVisible();
    await expect(cartao(page)).toContainText("No Quest Log desde hoje");
    await expect(cartao(page)).toContainText("Nível 1, Aprendiz, 0 XP no total");
    await expect(cartao(page)).not.toContainText("@");
    await expect(cartao(page).locator("[data-fundo]")).toHaveAttribute("data-fundo", "fita");
    await expect(cartao(page).locator("[data-moldura]")).toHaveAttribute("data-moldura", "simples");
    await semViolacoes(page);
  });

  await test.step("a prévia muda a cada escolha, e o cartão espera o Salvar", async () => {
    await cartao(page).getByRole("button", { name: "Escrever uma biografia curta" }).click();
    await expect(janela(page).getByLabel("Biografia")).toBeFocused();
    await janela(page).getByLabel("Biografia").fill("Leio o livro antes do filme.");
    await janela(page).getByLabel("Nome", { exact: true }).fill("Zélia");
    await janela(page).getByLabel("Nome de usuário").fill(usuario.toUpperCase());
    await expect(janela(page).getByLabel("Nome de usuário")).toHaveValue(usuario);
    await janela(page).getByRole("tab", { name: "Avatar" }).click();
    await opcao(page, "Claquete").click();
    await janela(page).getByRole("tab", { name: "Fundo" }).click();
    await opcao(page, "Telhados").click();
    await janela(page).getByRole("tab", { name: "Moldura" }).click();
    await opcao(page, "Quatro cores").click();

    await expect(previa(page)).toContainText("Zélia");
    await expect(previa(page).locator("[data-avatar]")).toHaveAttribute("data-avatar", "claquete");
    await expect(previa(page).locator("[data-fundo]")).toHaveAttribute("data-fundo", "telhados");
    await expect(previa(page).locator("[data-moldura]")).toHaveAttribute("data-moldura", "quatro-cores");
    await expect(page.getByRole("heading", { level: 1, name: "Seu perfil" })).toBeAttached();
    await semViolacoes(page);
  });

  await test.step("salvar fecha a janela, e o cartão e a barra mudam juntos", async () => {
    await salvar(page);
    await expect(page.getByRole("heading", { level: 1, name: "Zélia" })).toBeVisible();
    await expect(cartao(page)).toContainText(`@${usuario}`);
    await expect(cartao(page)).toContainText("Leio o livro antes do filme.");
    await expect(cartao(page).locator("[data-avatar]")).toHaveAttribute("data-avatar", "claquete");
    await expect(cartao(page).locator("[data-fundo]")).toHaveAttribute("data-fundo", "telhados");
    // A barra de cima só existe no computador.
    if (!isMobile) await expect(page.locator("header [data-avatar]")).toHaveAttribute("data-avatar", "claquete");
    if (!isMobile) await expect(page.locator("header [data-moldura]")).toHaveAttribute("data-moldura", "quatro-cores");
    await page.reload();
    await expect(cartao(page)).toContainText(`@${usuario}`);
    await expect(cartao(page).locator("[data-moldura]")).toHaveAttribute("data-moldura", "quatro-cores");
  });

  await test.step("Esc descarta o que mudou e devolve o foco ao Editar perfil", async () => {
    await cartao(page).getByRole("button", { name: "Editar perfil" }).click();
    await janela(page).getByLabel("Nome", { exact: true }).fill("Outra pessoa");
    await page.keyboard.press("Escape");
    await expect(janela(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Zélia" })).toBeVisible();
    await expect(cartao(page).getByRole("button", { name: "Editar perfil" })).toBeFocused();
  });

  await test.step("Minha conta não tem mais o nome nem o avatar", async () => {
    await page.getByRole("link", { name: /Mudar o e-mail ou a senha/ }).click();
    await expect(page).toHaveURL(/\/perfil\/conta$/);
    await expect(page.getByRole("main").getByRole("heading", { level: 2 })).toHaveText(["E-mail", "Senha", "Quem vê o quê", "Meus dados", "Excluir a conta"]);
  });
});

test("cartão: o nome de usuário de outra pessoa não fica, e o que ela deixa fica livre na hora", async ({ page, browser }) => {
  test.slow();
  const daAna = usuarioNovo();
  const novoDaAna = usuarioNovo();
  await criarContaConfirmada(page);
  const paginaDoBruno = await (await browser.newContext()).newPage();
  await criarContaConfirmada(paginaDoBruno);

  await test.step("a Ana fica com o nome", async () => {
    await page.goto("/perfil");
    await cartao(page).getByRole("button", { name: "Editar perfil" }).click();
    await janela(page).getByLabel("Nome de usuário").fill(daAna);
    await salvar(page);
  });

  await test.step("o Bruno não consegue o mesmo", async () => {
    await paginaDoBruno.goto("/perfil");
    await cartao(paginaDoBruno).getByRole("button", { name: "Editar perfil" }).click();
    await janela(paginaDoBruno).getByLabel("Nome de usuário").fill(daAna);
    await janela(paginaDoBruno).getByRole("button", { name: "Salvar" }).click();
    await expect(janela(paginaDoBruno).getByLabel("Nome de usuário")).toHaveAccessibleDescription("Este nome de usuário já tem dono.");
    await expect(janela(paginaDoBruno).getByLabel("Nome de usuário")).toBeFocused();
    await expect(janela(paginaDoBruno)).toBeVisible();
  });

  await test.step("a Ana troca, e o Bruno fica com o antigo dela", async () => {
    await cartao(page).getByRole("button", { name: "Editar perfil" }).click();
    await janela(page).getByLabel("Nome de usuário").fill(novoDaAna);
    await salvar(page);
    await expect(cartao(page)).toContainText(`@${novoDaAna}`);

    await salvar(paginaDoBruno);
    await expect(cartao(paginaDoBruno)).toContainText(`@${daAna}`);
  });
  await paginaDoBruno.context().close();
});
