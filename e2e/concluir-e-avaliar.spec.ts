import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  concluirPelaFicha,
  contaComOsItens,
  esperarGravar,
  esperarATelaParar,
  esperarOEfeitoDaFita,
  esperarOTitulo,
  mudarStatusPara,
  type ItemDaBuscaFalsa,
} from "./apoio/backlog";
import { esperarResponder } from "./apoio/conta";

// Concluir e avaliar pela ficha: docs/features/ql-04-concluir-e-avaliar.feature. A tarefa
// principal: "Terminei um filme, quero dar nota 4,5 e encontrá-lo novamente na estante". A busca
// é simulada; o status, a nota e o XP gravam no Supabase local.

const MATRIX: ItemDaBuscaFalsa = { id: "tmdb-filme-603", midia: "filme", titulo: "Matrix", tituloOriginal: null, ano: 1999, autoria: null, capa: null, nota: null };
const DUNA: ItemDaBuscaFalsa = { ...MATRIX, id: "ol-OL893414W", midia: "livro", titulo: "Duna", ano: 1965, autoria: "Frank Herbert" };
// Para este, as fontes falsas fazem o TMDB responder com erro (e2e/apoio/fontes-falsas.mjs).
const MATRIX_RELOADED: ItemDaBuscaFalsa = { ...MATRIX, id: "tmdb-filme-604", titulo: "Matrix Reloaded", ano: 2003 };

const nota = (page: Page) => page.getByRole("group", { name: "Sua nota" });
const notaDoPublico = (page: Page) => page.getByRole("article").getByText(/^Nota do público:/);
const concluido = (page: Page) => page.getByRole("article").getByText(/^Concluído · em \d/);

async function semViolacoes(page: Page) {
  await esperarOEfeitoDaFita(page);
  await esperarOTitulo(page);
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations).toEqual([]);
}

/** Uma conta nova com Matrix em Assistindo, na ficha dele. */
async function matrixAssistindo(page: Page) {
  await contaComOsItens(page, [MATRIX]);
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Assistindo"));
}

/** As Server Actions (os POSTs com o cabeçalho next-action) passam por `acao`; o resto segue. */
async function interceptarAsGravacoes(page: Page, acao: "atrasar" | "derrubar" | "atrasar e derrubar") {
  await page.route("**/*", async (rota) => {
    const pedido = rota.request();
    if (pedido.method() !== "POST" || !("next-action" in pedido.headers())) return rota.fallback();
    if (acao === "derrubar") return rota.abort("failed");
    await new Promise((esperar) => setTimeout(esperar, 1_500));
    if (acao === "atrasar e derrubar") return rota.abort("failed");
    return rota.fallback();
  });
}

/**
 * Dá 4,5 com as gravações derrubadas. O check() lê a marca uma vez só, logo depois do clique, e pode
 * cair no instante em que a falha volta: aqui, a conferência espera a tela assentar (17/12/2026).
 */
async function darQuatroEMeiaSemGravar(page: Page) {
  await esperarResponder(page, ".dar-nota-radio");
  const quatroEMeia = nota(page).getByRole("radio", { name: "4 estrelas e meia" });
  await quatroEMeia.click();
  await expect(nota(page).getByRole("button", { name: "Tentar novamente" })).toBeVisible();
  await expect(quatroEMeia).toBeChecked();
}

/**
 * Segura as gravações até o teste soltá-las, para conferir o que a tela mostra enquanto elas estão
 * a caminho sem depender de um atraso fixo: no celular, rolar até o "← Backlog" pode levar mais
 * de 1 s. Solta derrubando ou deixando seguir.
 */
async function segurarAsGravacoes(page: Page) {
  let soltar!: (acao: "derrubar" | "seguir") => void;
  const solta = new Promise<"derrubar" | "seguir">((resolver) => (soltar = resolver));
  await page.route("**/*", async (rota) => {
    const pedido = rota.request();
    if (pedido.method() !== "POST" || !("next-action" in pedido.headers())) return rota.fallback();
    return (await solta) === "derrubar" ? rota.abort("failed") : rota.fallback();
  });
  return soltar;
}

test("concluir: o filme é marcado como assistido, mostra o XP e a nota 4,5 fica salva ao recarregar", async ({ page }) => {
  test.slow();
  await matrixAssistindo(page);

  await test.step("a ficha destaca Marcar como assistido, que pergunta antes", async () => {
    const botao = page.getByRole("button", { name: "Marcar como assistido", exact: true });
    await expect(botao).toHaveClass(/botao-principal/);
    await botao.click();
    await expect(page.getByRole("heading", { name: "Marcar Matrix como assistido?" })).toBeFocused();
    await semViolacoes(page);
  });

  await test.step("confirmar mostra Filme concluído e +500 XP no lugar do botão", async () => {
    await esperarGravar(page, () => page.getByRole("button", { name: "Confirmar +500 XP" }).click());
    const resultado = page.getByRole("heading", { name: "Filme concluído" });
    await expect(resultado).toBeFocused();
    await expect(resultado).toHaveAccessibleDescription("+500 XP");
    await expect(nota(page).getByRole("status")).toHaveText("Opcional · a primeira nota dá +200 XP");
    await semViolacoes(page);
  });

  await test.step("4 estrelas e meia mostra 4,5 e Salvando… até o servidor confirmar", async () => {
    await interceptarAsGravacoes(page, "atrasar");
    await nota(page).getByRole("radio", { name: "4 estrelas e meia" }).check();
    await expect(nota(page).getByText("4,5", { exact: true })).toBeVisible();
    await expect(nota(page).getByRole("status")).toHaveText("Salvando…");
    await expect(nota(page).getByRole("status")).toHaveText("Nota salva+200 XP", { timeout: 10_000 });
    await page.unrouteAll({ behavior: "wait" });
  });

  await test.step("ao recarregar, Matrix está concluído com a nota 4,5", async () => {
    await page.reload();
    await expect(concluido(page)).toBeVisible();
    await expect(nota(page).getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
    await expect(nota(page).getByText("4,5", { exact: true })).toBeVisible();
    await semViolacoes(page);
  });
});

/** Conta as notas que a página manda tocar, para conferir o som sem ouvir. */
async function contarAsNotasDoPiano(page: Page) {
  await page.addInitScript(() => {
    const tocar = AudioBufferSourceNode.prototype.start;
    Object.assign(window, { notasTocadas: 0 });
    AudioBufferSourceNode.prototype.start = function (...quando) {
      (window as unknown as { notasTocadas: number }).notasTocadas++;
      return tocar.apply(this, quando);
    };
  });
  return () => page.evaluate(() => (window as unknown as { notasTocadas: number }).notasTocadas);
}

// A comemoração de concluir (QL-05), na regra "concluir comemora" do mesmo arquivo.
test("comemoração: o nível novo passa pela tela, a nota soma na mesma barra, e o botão cala o som", async ({ page }) => {
  test.slow();
  const erros: string[] = [];
  page.on("console", (mensagem) => mensagem.type() === "error" && erros.push(mensagem.text()));
  const notasTocadas = await contarAsNotasDoPiano(page);
  // Um livro, e não um filme: os 1.500 XP dele levam uma conta nova ao nível 2.
  await contaComOsItens(page, [DUNA]);
  await page.goto(`/backlog/${DUNA.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Lendo"));
  const comemoracao = page.locator(".comemoracao");

  await test.step("concluir leva ao nível 2, por cima da tela", async () => {
    await concluirPelaFicha(page, "Marcar como lido");
    // O nível passa 1 s depois de o servidor gravar, e fica só 1,5 s: espera desde já, sem perder a vez.
    await expect(page.locator(".subida-de-nivel-numero")).toHaveText("2", { timeout: 20_000 });
    await expect(page.locator(".subida-de-nivel")).toHaveCount(0);
    await expect(comemoracao).not.toHaveAttribute("data-animando");
    await expect(comemoracao.locator(".comemoracao-nivel-nome")).toHaveText("Você chegou ao nível 2");
    await expect(comemoracao.locator(".comemoracao-falta")).toHaveText("Faltam 1.500 XP para o nível 3");
    expect(await notasTocadas()).toBeGreaterThan(10);
    expect(erros.filter((erro) => erro.includes("[Som]") || erro.includes("[Comemoração]"))).toEqual([]);
  });

  await test.step("sem som, a primeira nota soma 200 XP na mesma barra, em silêncio", async () => {
    const som = comemoracao.getByRole("button", { name: "Som", exact: true });
    await expect(som).toHaveAttribute("aria-pressed", "true");
    const lado = (await som.boundingBox())!;
    expect([lado.width, lado.height]).toEqual([44, 44]);
    await som.click();
    await expect(som).toHaveAttribute("aria-pressed", "false");
    const antes = await notasTocadas();
    // A barra só soma os 200 XP quando o servidor responde.
    await esperarGravar(page, () => nota(page).getByRole("radio", { name: "4 estrelas e meia" }).check());
    await expect(comemoracao.locator(".comemoracao-falta")).toHaveText("Faltam 1.300 XP para o nível 3");
    expect(await notasTocadas()).toBe(antes);
    expect(await page.evaluate(() => localStorage.getItem("quest-log:som"))).toBe("desligado");
  });
});

test("comemoração: com o movimento reduzido, tudo já aparece pronto", async ({ page }) => {
  test.slow();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await matrixAssistindo(page);
  await concluirPelaFicha(page, "Marcar como assistido");

  // Na primeira vez em que a caixa existe, ela já é a do fim, e nada passa por cima da tela.
  const comemoracao = page.locator(".comemoracao");
  await expect(comemoracao).toBeVisible({ timeout: 20_000 });
  expect(await comemoracao.locator(".comemoracao-xp").textContent()).toBe("+500 XP");
  expect(await comemoracao.locator(".comemoracao-falta").textContent()).toBe("Faltam 500 XP para o nível 2");
  await expect(page.locator(".subida-de-nivel")).toHaveCount(0);
  await semViolacoes(page);
});

test("concluir: se a nota não grava, a conclusão fica, e Tentar novamente grava a mesma nota", async ({ page }) => {
  test.slow();
  await matrixAssistindo(page);
  await esperarGravar(page, () => page.getByRole("button", { name: "Marcar como assistido", exact: true }).click().then(() => page.getByRole("button", { name: "Confirmar +500 XP" }).click()));

  await test.step("sem conseguir gravar, a ficha avisa junto das estrelas", async () => {
    await interceptarAsGravacoes(page, "derrubar");
    await darQuatroEMeiaSemGravar(page);
    await expect(nota(page).getByText("Não deu para salvar a sua nota.")).toBeVisible();
    await expect(nota(page).getByRole("button", { name: "Tentar novamente" })).toBeVisible();
    await semViolacoes(page);
  });

  await test.step("ao recarregar, Matrix continua concluído e sem nota", async () => {
    await page.unrouteAll({ behavior: "wait" });
    await page.reload();
    await expect(concluido(page)).toBeVisible();
    await expect(nota(page).getByRole("radio", { checked: true })).toHaveCount(0);
  });

  await test.step("Tentar novamente grava a mesma 4,5, com os 200 XP", async () => {
    await interceptarAsGravacoes(page, "derrubar");
    await darQuatroEMeiaSemGravar(page);
    await expect(nota(page).getByRole("button", { name: "Tentar novamente" })).toBeVisible();
    await page.unrouteAll({ behavior: "wait" });
    await esperarGravar(page, () => nota(page).getByRole("button", { name: "Tentar novamente" }).click());
    await expect(nota(page).getByRole("status")).toHaveText("Nota salva+200 XP");
    await page.reload();
    await expect(nota(page).getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
  });
});

/** Aperta Tab até o foco chegar em `alvo`, como quem usa o teclado. */
async function tabAte(page: Page, alvo: Locator) {
  for (let vez = 0; vez < 40; vez++) {
    await page.keyboard.press("Tab");
    if (await alvo.evaluate((elemento) => elemento === document.activeElement)) return;
  }
  throw new Error("O Tab não chegou ao alvo.");
}

/** O contorno do foco aparece (no próprio elemento ou, nas estrelas, na metade em volta). */
async function contornoVisivel(alvo: Locator) {
  const contorno = await alvo.evaluate((elemento) => {
    const comContorno = elemento.closest("label") ?? elemento;
    return getComputedStyle(comContorno).outlineStyle;
  });
  expect(contorno).not.toBe("none");
}

test("concluir: na volta ao Backlog, o aviso diz para onde Matrix foi, uma vez só", async ({ page }) => {
  test.slow();
  await matrixAssistindo(page);
  const aviso = page.getByRole("status").filter({ hasText: "Matrix foi para Concluídos" });

  await test.step("pelo Backlog filtrado por Em andamento, a ficha conclui Matrix", async () => {
    await page.goto("/backlog?status=em_andamento");
    await page.getByRole("link", { name: /^Matrix, filme/ }).click();
    await expect(page).toHaveURL(/\/backlog\/tmdb-filme-603\?status=em_andamento$/);
    await page.getByRole("button", { name: "Marcar como assistido", exact: true }).click();
    await esperarGravar(page, () => page.getByRole("button", { name: "Confirmar +500 XP" }).click());
    await expect(page.getByRole("heading", { name: "Filme concluído" })).toBeVisible();
  });

  await test.step("o ← Backlog volta ao filtro, com o aviso no lugar de Matrix", async () => {
    // O "← Backlog" da página, e não o da barra do app, que leva ao Backlog sem filtros.
    await page.getByRole("main").getByRole("link", { name: "Backlog", exact: true }).click();
    await expect(page).toHaveURL(/\/backlog\?status=em_andamento$/);
    await expect(aviso).toBeVisible();
    await expect(page.getByRole("link", { name: /^Matrix, filme/ })).toHaveCount(0);
    // A comemoração parou no meio, e o nível não passa por cima do Backlog.
    await expect(page.locator(".comemoracao[data-animando]")).toHaveCount(0);
    await expect(page.locator(".subida-de-nivel")).toHaveCount(0);
    await semViolacoes(page);
  });

  await test.step("Ver nos concluídos abre o Backlog filtrado por Concluído, com Matrix lá", async () => {
    await aviso.getByRole("link", { name: "Ver nos concluídos" }).click();
    await expect(page).toHaveURL(/\/backlog\?status=concluido$/);
    await expect(page.getByRole("link", { name: /^Matrix, filme/ })).toBeVisible();
    await expect(aviso).toHaveCount(0);
  });

  await test.step("ao recarregar, o aviso não aparece de novo", async () => {
    await page.reload();
    await expect(page.getByRole("link", { name: /^Matrix, filme/ })).toBeVisible();
    await expect(page.getByText("Matrix foi para Concluídos")).toHaveCount(0);
  });
});

test("concluir: a nota do público vem da fonte, à parte da sua, e não muda quando você dá a sua", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [MATRIX]);
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));

  await test.step("a ficha mostra a nota do TMDB fora da Sua nota", async () => {
    await expect(notaDoPublico(page)).toHaveText("Nota do público: 4,1 no TMDB");
    await expect(nota(page)).not.toContainText("4,1");
  });

  await test.step("dar 4 estrelas não muda a nota do público", async () => {
    await esperarGravar(page, () => nota(page).getByRole("radio", { name: "4 estrelas", exact: true }).check());
    await expect(nota(page).getByRole("status")).toHaveText("Nota salva+200 XP");
    await expect(notaDoPublico(page)).toHaveText("Nota do público: 4,1 no TMDB");
    await semViolacoes(page);
  });
});

test("concluir: com o TMDB fora do ar, a nota do público fica indisponível, e a sua funciona", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [MATRIX_RELOADED]);
  await page.goto(`/backlog/${MATRIX_RELOADED.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));

  await expect(notaDoPublico(page)).toHaveText("Nota do público: indisponível agora");
  await esperarGravar(page, () => nota(page).getByRole("radio", { name: "4 estrelas e meia" }).check());
  await expect(nota(page).getByRole("status")).toHaveText("Nota salva+200 XP");
  await page.reload();
  await expect(nota(page).getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
});

test("concluir: no computador, concluir e dar nota só com o teclado", async ({ page }) => {
  test.skip(test.info().project.name === "celular", "O teclado é o caminho do computador.");
  test.slow();
  await matrixAssistindo(page);

  const marcar = page.getByRole("button", { name: "Marcar como assistido", exact: true });
  await tabAte(page, marcar);
  await contornoVisivel(marcar);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { name: "Marcar Matrix como assistido?" })).toBeFocused();

  const confirmar = page.getByRole("button", { name: "Confirmar +500 XP" });
  await tabAte(page, confirmar);
  await contornoVisivel(confirmar);
  await esperarGravar(page, () => page.keyboard.press("Enter"));
  await expect(page.getByRole("heading", { name: "Filme concluído" })).toBeFocused();

  // Sem nota, o Tab entra pela primeira estrela; a seta para a esquerda volta pelo fim: 5, depois 4,5.
  const primeira = nota(page).getByRole("radio", { name: "meia estrela" });
  await tabAte(page, primeira);
  await contornoVisivel(primeira);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");
  await expect(nota(page).getByRole("radio", { name: "4 estrelas e meia" })).toBeFocused();
  await contornoVisivel(nota(page).getByRole("radio", { name: "4 estrelas e meia" }));
  await expect(nota(page).getByText("4,5", { exact: true })).toBeVisible();
  await expect(nota(page).getByRole("status")).toHaveText("Nota salva");
  await page.reload();
  await expect(nota(page).getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
});

test("concluir: no celular, deslizar o dedo pelas estrelas dá meia estrela", async ({ page }) => {
  test.skip(test.info().project.name !== "celular", "O dedo é o caminho do celular.");
  test.slow();
  await contaComOsItens(page, [MATRIX]);
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));

  // O mouse do Playwright pode ter parado em cima das estrelas, e a prévia mostraria o número.
  await page.mouse.move(0, 0);
  const faixa = page.locator(".dar-nota-estrelas");
  await expect(nota(page).locator(".dar-nota-numero")).toHaveText("");
  // A comemoração rola a tela e deixa as estrelas atrás da barra de fitas: espera o fim e vai até elas.
  await expect(page.locator(".comemoracao")).toBeVisible();
  await expect(page.locator(".comemoracao")).not.toHaveAttribute("data-animando", "true");
  await faixa.evaluate((estrelas) => estrelas.scrollIntoView({ block: "center", behavior: "instant" }));
  const caixa = await faixa.boundingBox();
  if (!caixa) throw new Error("A faixa das estrelas não apareceu.");

  await test.step("a faixa das estrelas tem pelo menos 44 px de altura", async () => {
    expect(caixa.height).toBeGreaterThanOrEqual(44);
  });


  await test.step("deslizar até a metade da quinta estrela mostra 4,5, e soltar grava", async () => {
    // O Playwright não desliza o dedo: o protocolo do Chromium manda os toques de verdade.
    const cdp = await page.context().newCDPSession(page);
    const y = caixa.y + caixa.height / 2;
    const toque = (type: "touchStart" | "touchMove" | "touchEnd", x?: number) =>
      cdp.send("Input.dispatchTouchEvent", { type, touchPoints: x === undefined ? [] : [{ x, y }] });
    await toque("touchStart", caixa.x + 10);
    await toque("touchMove", caixa.x + caixa.width * 0.5);
    await toque("touchMove", caixa.x + caixa.width * 0.85);
    await expect(nota(page).getByText("4,5", { exact: true })).toBeVisible();
    await esperarGravar(page, () => toque("touchEnd").then(() => undefined));
    await expect(nota(page).getByRole("status")).toHaveText("Nota salva+200 XP");
    await page.reload();
    await expect(nota(page).getByRole("radio", { name: "4 estrelas e meia" })).toBeChecked();
  });

  await test.step("com o número, a faixa fica do mesmo tamanho, e os dois cabem na tela, na mesma linha", async () => {
    // A faixa sem nota foi medida antes do dedo: se o número tomasse espaço ao aparecer, as
    // estrelas encolheriam debaixo do dedo no primeiro toque.
    const largura = page.viewportSize()?.width ?? 0;
    const faixaComNumero = await faixa.boundingBox();
    const numero = await nota(page).locator(".dar-nota-numero").boundingBox();
    if (!faixaComNumero || !numero) throw new Error("A faixa ou o número da nota não apareceu.");
    expect(faixaComNumero.width).toBeCloseTo(caixa.width, 0);
    expect(faixaComNumero.x + faixaComNumero.width).toBeLessThanOrEqual(largura);
    expect(numero.x + numero.width).toBeLessThanOrEqual(largura);
    expect(numero.y).toBeLessThan(faixaComNumero.y + faixaComNumero.height);
  });
});

// O P3 da revisão integrada: a regra "com uma gravação a caminho, a volta avisa que está
// salvando e só sai depois", em docs/features/ql-04-concluir-e-avaliar.feature.
test("volta: com a nota a caminho, o ← Backlog avisa que está salvando, fica se ela falha e sai quando grava", async ({ page }) => {
  test.slow();
  await matrixAssistindo(page);
  await page.getByRole("button", { name: "Marcar como assistido", exact: true }).click();
  await esperarGravar(page, () => page.getByRole("button", { name: "Confirmar +500 XP" }).click());
  // O "← Backlog" da página, e não o da barra do app.
  const voltar = page.getByRole("main").getByRole("link", { name: "Backlog", exact: true });
  const salvando = page.getByRole("main").getByRole("link", { name: "Salvando antes de voltar…" });

  await test.step("a nota falha enquanto espero: fico na ficha, com o erro", async () => {
    const soltar = await segurarAsGravacoes(page);
    await nota(page).getByRole("radio", { name: "4 estrelas e meia" }).check();
    await voltar.click();
    await expect(salvando).toHaveAttribute("aria-busy", "true");
    await expect(page.getByRole("status").filter({ hasText: "Salvando antes de voltar…" })).toBeAttached();
    soltar("derrubar");
    await expect(nota(page).getByText("Não deu para salvar a sua nota.")).toBeVisible();
    await expect(voltar).toBeVisible();
    await expect(page).toHaveURL(/\/backlog\/tmdb-filme-603$/);
    await semViolacoes(page);
  });

  await test.step("com a nota a caminho, o segundo toque não faz nada, e a volta vem quando ela grava", async () => {
    await page.unrouteAll({ behavior: "wait" });
    const soltar = await segurarAsGravacoes(page);
    await nota(page).getByRole("radio", { name: "4 estrelas", exact: true }).check();
    await voltar.click();
    await salvando.click();
    await expect(page).toHaveURL(/\/backlog\/tmdb-filme-603$/);
    soltar("seguir");
    // A volta soma a gravação e a navegação, que espera a página nova do servidor: com a suíte
    // inteira rodando, passa dos 5 s de costume.
    await expect(page).toHaveURL(/\/backlog$/, { timeout: 15_000 });
    await expect(page.getByRole("link", { name: /^Matrix, filme/ })).toBeVisible();
  });

  await test.step("a nota 4 ficou salva", async () => {
    await page.unrouteAll({ behavior: "wait" });
    await page.goto(`/backlog/${MATRIX.id}`);
    await expect(nota(page).getByRole("radio", { name: "4 estrelas", exact: true })).toBeChecked();
  });
});

// O P6 da revisão integrada: o cenário "A meia estrela cabe o dedo", em
// docs/features/ql-04-concluir-e-avaliar.feature.
test("concluir: no celular, a Sua nota fica abaixo da capa, e cada meia estrela cabe o dedo", async ({ page }) => {
  test.slow();
  await contaComOsItens(page, [MATRIX]);
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto(`/backlog/${MATRIX.id}`);
  await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
  const ficha = page.getByRole("article");
  const capa = await ficha.locator(".pagina-do-item-capa").boundingBox();
  const fichaInteira = await ficha.boundingBox();
  const sua = await nota(page).boundingBox();
  const titulo = await page.getByRole("heading", { level: 1, name: "Matrix" }).boundingBox();
  if (!capa || !fichaInteira || !sua || !titulo) throw new Error("A ficha não apareceu inteira.");

  await test.step("a Sua nota fica abaixo da capa, com a largura toda da ficha", async () => {
    expect(sua.y).toBeGreaterThanOrEqual(capa.y + capa.height);
    expect(sua.x).toBeCloseTo(fichaInteira.x, 0);
    expect(sua.width).toBeCloseTo(fichaInteira.width, 0);
  });

  await test.step("cada meia estrela tem pelo menos 24 px de largura", async () => {
    const larguras = await nota(page)
      .getByRole("radio")
      .evaluateAll((radios) => radios.map((radio) => radio.getBoundingClientRect().width));
    expect(larguras).toHaveLength(10);
    expect(Math.min(...larguras)).toBeGreaterThanOrEqual(24);
  });

  await test.step("o título continua ao lado da capa", async () => {
    expect(titulo.x).toBeGreaterThanOrEqual(capa.x + capa.width);
    expect(titulo.y).toBeLessThan(capa.y + capa.height);
  });

  await test.step("no computador, a Sua nota continua na coluna ao lado da capa", async () => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const capaNoComputador = await ficha.locator(".pagina-do-item-capa").boundingBox();
    const suaNoComputador = await nota(page).boundingBox();
    if (!capaNoComputador || !suaNoComputador) throw new Error("A ficha não apareceu inteira.");
    expect(suaNoComputador.x).toBeGreaterThanOrEqual(capaNoComputador.x + capaNoComputador.width);
  });

  await test.step("sem problemas de acessibilidade", async () => {
    await page.setViewportSize({ width: 360, height: 780 });
    await semViolacoes(page);
  });
});

test("concluir: no celular, logo depois de concluir, o resultado, a nota, o card e as opções de status ficam abaixo da capa, com a largura toda", async ({ page }) => {
  // Achado da revisão das jornadas novas (14/12/2026, docs/revisao-integrada.md): o resultado e o
  // botão do card ficavam na coluna estreita ao lado da capa, e a quest completada quebrava em 6 linhas.
  test.slow();
  await page.setViewportSize({ width: 360, height: 780 });
  await matrixAssistindo(page);
  const ficha = page.getByRole("article");
  const caixa = async (alvo: Locator) => {
    await esperarATelaParar(page);
    const medida = await alvo.boundingBox();
    if (!medida) throw new Error("A ficha não apareceu inteira.");
    return medida;
  };
  const capa = await caixa(ficha.locator(".pagina-do-item-capa"));

  // Decidido em 15/12/2026: antes, só o item concluído descia para baixo da capa.
  await test.step("em andamento, o Marcar como assistido já fica abaixo da capa, com a largura toda e numa linha só", async () => {
    const marcar = await caixa(page.getByRole("button", { name: "Marcar como assistido", exact: true }));
    expect(marcar.y).toBeGreaterThanOrEqual(capa.y + capa.height);
    expect(marcar.width).toBeCloseTo((await caixa(ficha)).width, 0);
    // A transição de entrada pode devolver 47,99997 px para a tecla de 48 px no Chromium.
    expect(marcar.height).toBeCloseTo(48, 2);
  });

  await test.step("a pergunta aparece inteira, com os dois botões acima da barra de fitas", async () => {
    await page.getByRole("button", { name: "Marcar como assistido", exact: true }).click();
    const barra = await caixa(page.getByRole("navigation", { name: "Principal" }).filter({ visible: true }));
    const confirmar = await caixa(page.getByRole("button", { name: "Confirmar +500 XP" }));
    const cancelar = await caixa(page.getByRole("button", { name: "Cancelar" }));
    expect(confirmar.height).toBeCloseTo(48, 2);
    expect(cancelar.y + cancelar.height).toBeLessThanOrEqual(barra.y);
    await page.getByRole("button", { name: "Cancelar" }).click();
  });

  await test.step("concluído, cada parte começa na margem da ficha, abaixo da capa", async () => {
    await esperarGravar(page, () => concluirPelaFicha(page, "Marcar como assistido"));
    // A página rola para a comemoração caber: a capa é medida de novo, junto com as partes.
    await expect(page.locator(".comemoracao")).not.toHaveAttribute("data-animando");
    const capaAgora = await caixa(ficha.locator(".pagina-do-item-capa"));
    const fichaInteira = await caixa(ficha);
    const partes = {
      resultado: page.locator(".comemoracao"),
      nota: nota(page),
      card: page.getByRole("button", { name: "Compartilhar", exact: true }),
      status: page.getByRole("list", { name: "Status" }),
    };
    for (const [nome, parte] of Object.entries(partes)) {
      const medida = await caixa(parte);
      expect(medida.y, nome).toBeGreaterThanOrEqual(capaAgora.y + capaAgora.height);
      expect(medida.x, nome).toBeCloseTo(fichaInteira.x, 0);
    }
    expect((await caixa(partes.resultado)).width).toBeCloseTo(fichaInteira.width, 0);
  });

  await test.step("no computador, o resultado continua na coluna ao lado da capa", async () => {
    await page.setViewportSize({ width: 1280, height: 800 });
    const capaNoComputador = await caixa(ficha.locator(".pagina-do-item-capa"));
    const resultado = await caixa(page.locator(".comemoracao"));
    expect(resultado.x).toBeGreaterThanOrEqual(capaNoComputador.x + capaNoComputador.width);
  });

  await test.step("sem problemas de acessibilidade", async () => {
    await page.setViewportSize({ width: 360, height: 780 });
    await semViolacoes(page);
  });
});
