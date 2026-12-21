import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { contaComDuna, desmarcarAConclusao, esperarGravar, esperarOEfeitoDaFita, mudarStatusPara } from "./apoio/backlog";

// Gerenciar o backlog, parte da nota e do favorito (QL-04): docs/features/ql-04-backlog.feature.

test("backlog: o coração marca e desmarca o favorito, e fica gravado", async ({ page }) => {
  await contaComDuna(page);
  await page.goto("/backlog");
  const coracao = page.getByRole("button", { name: "Favorito: Duna" });

  await test.step("tocar no coração do card favorita", async () => {
    await expect(coracao).toHaveAttribute("aria-pressed", "false");
    await esperarGravar(page, () => coracao.click());
    await expect(coracao).toHaveAttribute("aria-pressed", "true");
    await page.reload();
    await expect(coracao).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("link", { name: /^Duna, .*, favorito$/ })).toBeVisible();
  });

  await test.step("tocar de novo desfavorita", async () => {
    await esperarGravar(page, () => coracao.click());
    await expect(coracao).toHaveAttribute("aria-pressed", "false");
    await page.reload();
    await expect(coracao).toHaveAttribute("aria-pressed", "false");
  });
});

test("backlog: a nota só existe em item concluído, troca sem voltar a sem nota, e some ao desmarcar", async ({ page }) => {
  // A jornada é longa: cria a conta, grava cinco vezes esperando o servidor e recarrega quatro.
  // Com a confirmação de desmarcar (QL-05) e o servidor dividido entre os workers, chegou ao
  // último passo depois dos 30 s; slow dá 90 s, sem repetir.
  test.slow();
  await contaComDuna(page);
  await page.goto("/backlog/ol-OL893415W");
  const nota = page.getByRole("group", { name: "Sua nota" });

  await test.step("um item que não está concluído não tem nota", async () => {
    await expect(page.getByRole("heading", { name: "Duna", level: 1 })).toBeVisible();
    await expect(nota).toHaveCount(0);
  });

  await test.step("ao concluir, aparecem as estrelas, sem nenhuma marcada", async () => {
    // A ficha só mostra as estrelas quando o servidor devolve o status novo: com o servidor
    // dividido entre os workers, isso passou dos 5 s no celular (09/12/2026).
    await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
    await expect(nota).toBeVisible();
    await expect(nota.getByRole("radio")).toHaveCount(10);
    await expect(nota.getByRole("radio", { checked: true })).toHaveCount(0);
  });

  await test.step("dar 4 estrelas e meia: fica gravada e aparece na estante", async () => {
    await esperarGravar(page, () => nota.getByRole("radio", { name: "4 estrelas e meia" }).check());
    await page.reload();
    await expect(nota.getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
    await esperarOEfeitoDaFita(page);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    expect(axe.violations.map((violacao) => violacao.id)).toEqual([]);
    await page.goto("/backlog?status=concluido");
    await page.getByRole("button", { name: "Ampliar Livros" }).click();
    await expect(page.getByRole("link", { name: /^Duna, .*Concluído · em .*, nota 4 estrelas e meia\. Abrir ficha$/ })).toBeVisible();
  });

  await test.step("trocar para 3 estrelas", async () => {
    await page.goto("/backlog/ol-OL893415W");
    await esperarGravar(page, () => nota.getByRole("radio", { name: "3 estrelas", exact: true }).check());
    await page.reload();
    await expect(nota.getByRole("radio", { name: "3 estrelas", exact: true })).toBeChecked();
  });

  await test.step("desmarcar a conclusão apaga a nota", async () => {
    await desmarcarAConclusao(page);
    await expect(nota).toHaveCount(0);
    await page.goto("/backlog?status=em_andamento");
    await expect(page.getByRole("link", { name: /^Duna, .*Lendo · desde [^,]*$/ })).toBeVisible();
  });
});
