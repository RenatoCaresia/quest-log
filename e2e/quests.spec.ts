import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import {
  concluirPelaFicha,
  contaComOsItens,
  esperarGravar,
  esperarOEfeitoDaFita,
  esperarOTitulo,
  mudarStatusPara,
  type ItemDaBuscaFalsa,
  medir,
} from "./apoio/backlog";
import { escutarOApp } from "./apoio/som";

// As side quests (QL-07): docs/features/ql-07-quests-e-metas.feature. A busca é simulada; as
// quests e o XP gravam no Supabase local, e quem dá a recompensa é o banco.

const MATRIX: ItemDaBuscaFalsa = { id: "tmdb-filme-603", midia: "filme", titulo: "Matrix", tituloOriginal: null, ano: 1999, autoria: null, capa: null, nota: null };

// "8 de janeiro" ou "8 de janeiro de 2027": as datas dependem do dia em que o teste roda.
const DATA = String.raw`\d{1,2}º? de [a-zç]+(?: de \d{4})?`;

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** O cartão de uma quest, pelo título que o leitor de tela ouve. */
const cartao = (page: Page, titulo: string) => page.getByRole("listitem").filter({ has: page.getByRole("heading", { name: titulo, level: 3, exact: true }) });

/** A janela de criar uma quest. */
const janela = (page: Page) => page.getByRole("dialog", { name: "Nova quest" });

/** Abre a Nova quest e a monta: a mídia, a quantidade pelo − e pelo +, e o prazo. */
async function montarQuest(page: Page, midia: string, quantidade: number, dias: string) {
  await page.getByRole("button", { name: "+ Nova quest" }).click();
  await expect(janela(page)).toBeVisible();
  await page.locator(".opcao-de-midia", { hasText: new RegExp(`^${midia}$`) }).click();
  const contador = page.getByRole("group", { name: "Quantidade" });
  const atual = Number(await contador.locator("output").textContent());
  const botao = contador.getByRole("button", { name: quantidade < atual ? "Diminuir a quantidade" : "Aumentar a quantidade" });
  for (let i = 0; i < Math.abs(quantidade - atual); i++) await botao.click();
  await expect(contador.locator("output")).toHaveText(String(quantidade));
  await page.getByLabel("Prazo em dias").fill(dias);
}

async function criarQuest(page: Page, midia: string, quantidade: number, dias: string) {
  await montarQuest(page, midia, quantidade, dias);
  await esperarGravar(page, () => page.getByRole("button", { name: "Criar quest" }).click());
  await expect(janela(page)).toHaveCount(0);
}

/** A telinha de completar uma quest, por cima da ficha. */
const telinha = (page: Page) => page.getByRole("dialog", { name: /^Quest completada/ });

test("completar a primeira quest dá a recompensa, na telinha e na tela de Quests", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  const som = await escutarOApp(page);
  await contaComOsItens(page, [MATRIX]);
  await page.goto("/quests");
  await expect(page.getByRole("heading", { name: "Side quests · 0 de 3 ativas" })).toBeVisible();

  await test.step("a nova quest mostra o resumo, até quando vai e a recompensa", async () => {
    await montarQuest(page, "Filme", 1, "7");
    const resumo = page.locator(".resumo-da-nova-quest");
    await expect(resumo).toContainText("Concluir 1 filme em 7 dias");
    await expect(resumo).toContainText(new RegExp(`Vai até ${DATA}, às 23:59`));
    await expect(resumo).toContainText("Recompensa: +250 XP");
    await expect(resumo).toContainText("Metade do XP dos itens pedidos: 1 × 500 ÷ 2.");
    await semViolacoes(page);
  });

  await test.step("calendario_AtalhoToqueETeclado_MantemUmPrazoSo", async () => {
    // Arrange: a mesma janela nos projetos de computador e celular
    const caixa = janela(page);
    const campo = caixa.getByLabel("Prazo em dias");
    const calendario = caixa.getByRole("region", { name: "Calendário do prazo" });
    const fim = calendario.getByRole("button", { pressed: true });
    await expect(fim).toHaveAccessibleName(/fim do prazo, 7 dias$/);

    // Act: hoje é o dia 1 e o teclado escolhe o seguinte sem criar a quest
    await calendario.getByRole("button", { name: /hoje, começo do prazo/ }).click();
    await expect(campo).toHaveValue("1");
    await fim.press("ArrowRight");
    await page.keyboard.press("Enter");

    // Assert
    await expect(campo).toHaveValue("2");
    await expect(fim).toBeFocused();
    await expect(fim).toHaveAccessibleName(/fim do prazo, 2 dias$/);
    await campo.fill("90");
    await expect(fim).toHaveAccessibleName(/fim do prazo, 90 dias$/);
    const tamanho = await medir(fim);
    expect(tamanho.height).toBeGreaterThanOrEqual(44);
    expect(tamanho.width).toBeGreaterThanOrEqual(44);
    expect(await caixa.evaluate((elemento) => elemento.scrollWidth <= elemento.clientWidth)).toBe(true);
    await campo.fill("7");
    await expect(fim).toHaveAccessibleName(/fim do prazo, 7 dias$/);
  });

  await test.step("o Esc fecha a janela sem criar, e o foco volta ao botão", async () => {
    await page.keyboard.press("Escape");
    await expect(janela(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "+ Nova quest" })).toBeFocused();
    await montarQuest(page, "Filme", 1, "7");
  });

  await test.step("criar põe a quest na lista, ativa, com o andamento para o leitor de tela", async () => {
    await esperarGravar(page, () => page.getByRole("button", { name: "Criar quest" }).click());
    await expect(page.getByRole("status").filter({ hasText: "Quest criada" })).toHaveText("Quest criada: Concluir 1 filme em 7 dias.");
    await expect(janela(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Side quests · 1 de 3 ativas" })).toBeFocused();
    const quest = cartao(page, "Concluir 1 filme em 7 dias");
    await expect(quest.locator(".sr-only").first()).toHaveText(new RegExp(`^ativa, 0 de 1, faltam 6 dias, até ${DATA}, recompensa de 250 XP$`));
    await expect(quest).toContainText("0 / 1");
    await expect(quest).toContainText("+250 XP");
    await expect(quest.getByRole("link", { name: "Escolher um filme" })).toHaveAttribute("href", "/backlog?midia=filme&status=quero");
    await semViolacoes(page);
  });

  await test.step("concluir Matrix completa a quest, e a telinha comemora com a música e o título", async () => {
    await page.goto(`/backlog/${MATRIX.id}`);
    await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
    await som.zerar();
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    await expect(telinha(page)).toHaveAccessibleName("Quest completada Concluir 1 filme em 7 dias");
    await expect(telinha(page)).toHaveAccessibleDescription("+500 XP, Quest completada: Concluir 1 filme em 7 dias, +250 XP, Novo no seu perfil: moldura Película");
    await esperarOEfeitoDaFita(page);
    await expect(telinha(page)).toContainText("6 dias antes do prazo");
    await expect(telinha(page)).toContainText("500 do filme e 250 da quest. +750 XP no total");
    await expect(telinha(page).locator(".comemoracao-nivel")).toContainText("750 de 1.000 XP");
    await expect(telinha(page).getByRole("link", { name: "Criar outra quest" })).toBeInViewport({ ratio: 1 });
    expect((await som.ouvido()).pico).toBeGreaterThan(0.01);
    await semViolacoes(page);
  });

  await test.step("Continuar volta à ficha, com a quest na caixa", async () => {
    await telinha(page).getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    const comemoracao = page.locator(".comemoracao");
    await expect(comemoracao.locator(".comemoracao-xp")).toHaveText("+500 XP");
    await expect(comemoracao.locator(".comemoracao-premio")).toHaveText("Quest completadaConcluir 1 filme em 7 dias+250 XP");
    await semViolacoes(page);
  });

  await test.step("pelo Ver em Quests, o histórico chega aberto, com a quest completada e a recompensa", async () => {
    await page.getByRole("link", { name: "Ver em Quests" }).click();
    await expect(page).toHaveURL(/\/quests#historico$/);
    await expect(page.getByRole("heading", { name: "Side quests · 0 de 3 ativas" })).toBeVisible();
    const quest = cartao(page, "Concluir 1 filme em 7 dias");
    await expect(quest).toBeVisible();
    await expect(quest.locator(".sr-only").first()).toHaveText(new RegExp(`^completada, 1 de 1, em ${DATA}, 250 XP recebidos$`));
    await expect(quest).toContainText(new RegExp(`Completada em ${DATA}`));
    await expect(quest).toContainText("+250 XP recebidos");
    await expect(quest.getByRole("button", { name: /Desistir/ })).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("sem o atalho, o histórico começa recolhido", async () => {
    await page.goto("/quests");
    await expect(page.getByText("Histórico · 1 encerrada")).toBeVisible();
    await expect(cartao(page, "Concluir 1 filme em 7 dias")).toBeHidden();
  });

  await test.step("desmarcar Matrix avisa que a quest também seria desfeita", async () => {
    await page.goto(`/backlog/${MATRIX.id}`);
    await mudarStatusPara(page, "Desmarcar conclusão");
    const pergunta = page.getByRole("dialog", { name: "Desmarcar conclusão" });
    await expect(pergunta).toHaveAccessibleDescription('Desmarcar a conclusão tira 750 XP: 500 do filme e 250 da quest "Concluir 1 filme em 7 dias".');
    await pergunta.getByRole("button", { name: "Cancelar" }).click();
  });
});

// O convite da telinha (21/12/2026): quem acabou de completar uma quest cria a próxima dali mesmo.
test("com menos movimento, a telinha já aparece pronta, e o convite abre a janela da nova quest", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await contaComOsItens(page, [MATRIX]);
  await page.goto("/quests");
  await criarQuest(page, "Filme", 1, "7");
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));

  await test.step("a quest completada, com o título que contou, cabe na tela", async () => {
    await expect(telinha(page).getByRole("heading", { name: "Concluir 1 filme em 7 dias" })).toBeFocused();
    await expect(telinha(page)).toContainText("+250 XP");
    for (const tamanho of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
      await page.setViewportSize(tamanho);
      for (const nome of ["Fechar", "Continuar"]) await expect(telinha(page).getByRole("button", { name: nome })).toBeInViewport({ ratio: 1 });
      await expect(telinha(page).getByRole("link", { name: "Criar outra quest" })).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
      // O que não cabe rola: não passa por cima dos botões.
      await expect(telinha(page).locator(".telinha-rola")).toHaveCSS("overflow-y", "auto");
    }
    await semViolacoes(page);
  });

  await test.step("Criar outra quest leva à janela aberta, e fechar devolve o foco ao botão", async () => {
    await telinha(page).getByRole("link", { name: "Criar outra quest" }).click();
    await expect(janela(page)).toBeVisible();
    await expect(page).toHaveURL(/\/quests$/);
    await expect(page.getByRole("dialog")).toHaveCount(1);
    await page.getByRole("button", { name: "Cancelar" }).click();
    await expect(janela(page)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "+ Nova quest" })).toBeFocused();
  });

  await test.step("recarregar não abre a janela de novo", async () => {
    await page.reload();
    await expect(page.getByRole("heading", { name: "Side quests · 0 de 3 ativas" })).toBeVisible();
    await expect(janela(page)).toHaveCount(0);
  });
});

test("o prazo vai de 1 a 90 dias, cabem 3 quests ativas, e desistir libera a vaga", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [MATRIX]);
  await page.goto("/quests");

  await test.step("um prazo de 91 dias não cria a quest", async () => {
    await montarQuest(page, "Jogo", 3, "91");
    await expect(janela(page).getByRole("button", { pressed: true })).toHaveCount(0);
    await page.getByRole("button", { name: "Criar quest" }).click();
    await expect(page.getByLabel("Prazo em dias")).toHaveAccessibleDescription("De 1 a 90 dias. Hoje conta como o 1º dia. O prazo vai de 1 a 90 dias.");
    await expect(page.getByRole("heading", { name: "Side quests · 0 de 3 ativas", includeHidden: true })).toBeVisible();
    await page.getByRole("button", { name: "Cancelar" }).click();
  });

  await test.step("com 3 ativas, o porquê fica no lugar do botão", async () => {
    await criarQuest(page, "Jogo", 3, "30");
    await criarQuest(page, "Série", 1, "10");
    await criarQuest(page, "Qualquer uma", 3, "1");
    await expect(page.getByRole("heading", { name: "Side quests · 3 de 3 ativas" })).toBeVisible();
    // As ativas vêm do prazo mais perto para o mais longe.
    await expect(page.getByRole("heading", { level: 3 })).toHaveText(["Concluir 3 itens em 1 dia", "Concluir 1 série em 10 dias", "Concluir 3 jogos em 30 dias"]);
    await expect(cartao(page, "Concluir 3 itens em 1 dia").locator(".sr-only").first()).toContainText("termina hoje, às 23:59");
    await expect(cartao(page, "Concluir 3 itens em 1 dia").getByText("Termina hoje", { exact: true })).toBeVisible();
    await expect(cartao(page, "Concluir 3 itens em 1 dia")).toContainText("Recompensa a calcular");
    await expect(page.getByText("Você já tem 3 quests ativas. Complete ou desista de uma para criar outra.")).toBeVisible();
    await expect(page.getByRole("button", { name: "+ Nova quest" })).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("desistir pergunta antes, tira a quest da tela e libera a vaga", async () => {
    const quest = cartao(page, "Concluir 1 série em 10 dias");
    await quest.getByRole("button", { name: "Desistir de Concluir 1 série em 10 dias" }).click();
    await expect(page.getByRole("heading", { name: "Desistir de Concluir 1 série em 10 dias?" })).toBeFocused();
    await esperarGravar(page, () => quest.getByRole("button", { name: "Desistir da quest" }).click());
    await expect(quest).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Side quests · 2 de 3 ativas" })).toBeFocused();
    await criarQuest(page, "Livro", 2, "14");
    await expect(page.getByRole("heading", { name: "Side quests · 3 de 3 ativas" })).toBeVisible();
    await semViolacoes(page);
  });
});
