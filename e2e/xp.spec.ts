import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { concluirPelaFicha, contaComDuna, esperarGravar, esperarOTitulo, mudarStatusPara } from "./apoio/backlog";

// XP e níveis (QL-05): docs/features/ql-05-xp-e-niveis.feature. A busca é simulada; o XP é
// gravado de verdade pelo gatilho do Supabase local, junto com cada mudança no backlog.

const REGRAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** O aviso do XP que saiu, na página do item: a região de status que mostra "−1.700 XP". */
const avisoDeXp = (page: Page) => page.getByRole("status").filter({ has: page.locator(".aviso-de-xp") });

/** No computador, o chip do perfil diz o nível e o XP; no celular, ele não aparece. */
async function conferirOChip(page: Page, nivel: number, xp: string) {
  if (test.info().project.name === "celular") return;
  // O texto do link junta "NÍVEL", o número escondido para o leitor de tela e o XP.
  const texto = new RegExp(`NÍVEL ${nivel},\\s*${xp.replace(".", "\\.")} XP`);
  await expect(page.getByRole("link", { name: /^Seu perfil/ })).toHaveText(texto);
}

async function semViolacoes(page: Page) {
  await esperarOTitulo(page);
  const axe = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
  expect(axe.violations.map((violacao) => violacao.id)).toEqual([]);
}

test("xp: concluir e dar a primeira nota dão XP, e desmarcar pede confirmação e estorna", async ({ page }) => {
  // A jornada é longa como a da nota (backlog-nota-e-favorito.spec.ts): cria a conta, grava
  // cinco vezes esperando o servidor e recarrega três. slow dá 90 s, sem repetir.
  test.slow();
  await contaComDuna(page);
  await page.goto("/backlog/ol-OL893415W");
  await expect(page.getByRole("heading", { name: "Duna", level: 1 })).toBeVisible();
  const nota = page.getByRole("group", { name: "Sua nota" });

  await test.step("uma conta nova começa com 0 XP, no nível 1", async () => {
    await conferirOChip(page, 1, "0");
  });

  // O primeiro livro concluído da conta também desbloqueia o Primeiro Passo (QL-06), com +500 XP.
  await test.step("concluir o primeiro livro dá 1.500 XP e os 500 do Primeiro Passo, e leva ao nível 2", async () => {
    await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
    // Pela lista de status, a comemoração é a mesma do botão (decidido em 16/12/2026).
    const resultado = page.getByRole("heading", { name: "Livro concluído" });
    await expect(resultado).toBeFocused();
    await expect(resultado).toHaveAccessibleDescription("+1.500 XP, Você chegou ao nível 2, Conquista desbloqueada: Primeiro Passo, +500 XP");
    await expect(page.locator(".comemoracao")).not.toHaveAttribute("data-animando", "true");
    await conferirOChip(page, 2, "2.000");
    await semViolacoes(page);
  });

  await test.step("a primeira nota dá 200 XP, e trocar a nota não dá mais", async () => {
    // O XP da nota aparece junto dela (docs/features/ql-04-concluir-e-avaliar.feature).
    await esperarGravar(page, () => nota.getByRole("radio", { name: "4 estrelas", exact: true }).check());
    await expect(nota.getByRole("status")).toHaveText("Nota salva+200 XP");
    await esperarGravar(page, () => nota.getByRole("radio", { name: "3 estrelas", exact: true }).check());
    await expect(nota.getByRole("status")).toHaveText("Nota salva");
    await page.reload();
    await conferirOChip(page, 2, "2.200");
  });

  await test.step("desmarcar pergunta antes, com o XP que sai, e cancelar não muda nada", async () => {
    await mudarStatusPara(page, "Desmarcar conclusão");
    const pergunta = page.getByRole("dialog", { name: "Desmarcar conclusão" });
    await expect(pergunta).toBeVisible();
    await expect(pergunta.getByText("Desmarcar a conclusão tira 1.700 XP.")).toBeVisible();
    await expect(pergunta.getByRole("button", { name: "Cancelar" })).toBeFocused();
    await semViolacoes(page);
    await pergunta.getByRole("button", { name: "Cancelar" }).click();
    await expect(pergunta).toBeHidden();
    // O foco volta à opção que abriu a pergunta, e a lista continua aberta.
    await expect(page.getByRole("button", { name: "Desmarcar conclusão" })).toBeFocused();
    await expect(page.getByRole("article").getByText(/^Concluído · em \d/)).toBeVisible();
    await expect(nota.getByRole("radio", { name: "3 estrelas", exact: true })).toBeChecked();
    await conferirOChip(page, 2, "2.200");
  });

  await test.step("confirmar estorna o XP da conclusão e o da nota, e volta ao nível 1, mas o Primeiro Passo fica", async () => {
    await page.getByRole("button", { name: "Desmarcar conclusão" }).click();
    const pergunta = page.getByRole("dialog", { name: "Desmarcar conclusão" });
    await esperarGravar(page, () => pergunta.getByRole("button", { name: "Desmarcar", exact: true }).click());
    await expect(avisoDeXp(page)).toHaveText("−1.700 XP, Você voltou ao nível 1");
    await expect(page.getByRole("article").getByText(/^Lendo · desde \d/)).toBeVisible();
    await expect(nota).toHaveCount(0);
    await page.reload();
    // A conquista desbloqueada fica, com os 500 XP dela (decidido em 10/12/2026).
    await conferirOChip(page, 1, "500");
  });

  await test.step("concluir de novo devolve o XP da conclusão, sem contar em dobro", async () => {
    // Em andamento, concluir é pelo botão da ficha, que pergunta antes (decidido em 08/12/2026).
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como lido"));
    // O resultado aparece no lugar do botão, com o foco nele, e o leitor de tela ouve o XP.
    const resultado = page.getByRole("heading", { name: "Livro concluído" });
    await expect(resultado).toBeFocused();
    // O Primeiro Passo não vem de novo: só os 1.500 XP do livro.
    await expect(resultado).toHaveAccessibleDescription("+1.500 XP, Você chegou ao nível 2");
    await page.reload();
    await conferirOChip(page, 2, "2.000");
  });
});
