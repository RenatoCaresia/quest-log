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
} from "./apoio/backlog";

// As side quests (QL-07): docs/features/ql-07-quests-e-metas.feature. A busca é simulada; as
// quests, o XP e as conquistas gravam no Supabase local, e quem dá a recompensa é o banco.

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

test("completar a primeira quest dá a recompensa e a Missão Cumprida, no aviso e na tela de Quests", async ({ page }) => {
  test.slow();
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

  await test.step("concluir Matrix completa a quest: o aviso mostra a quest e a Missão Cumprida", async () => {
    await page.goto(`/backlog/${MATRIX.id}`);
    await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    await expect(page.getByRole("heading", { name: "Filme concluído" })).toHaveAccessibleDescription(
      "+500 XP, Você chegou ao nível 2, Quest completada: Concluir 1 filme em 7 dias, +250 XP, " +
        "Conquista desbloqueada: Primeiro Passo, +500 XP, Conquista desbloqueada: Missão Cumprida, +500 XP",
    );
    const comemoracao = page.locator(".comemoracao");
    await expect(comemoracao.locator(".comemoracao-xp")).toHaveText("+500 XP");
    await expect(comemoracao.locator(".comemoracao-premio").first()).toHaveText("Quest completadaConcluir 1 filme em 7 dias+250 XP");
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

test("o prazo vai de 1 a 90 dias, cabem 3 quests ativas, e desistir libera a vaga", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [MATRIX]);
  await page.goto("/quests");

  await test.step("um prazo de 91 dias não cria a quest", async () => {
    await montarQuest(page, "Jogo", 3, "91");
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
