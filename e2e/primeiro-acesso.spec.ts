import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { linkDoEmail } from "./apoio/mailpit";
import { desmarcarAConclusao, esperarGravar, esperarOEfeitoDaFita, mudarStatusPara, esperarOTitulo } from "./apoio/backlog";
import { criarContaConfirmada, emailNovo, esperarResponder, preencherEEnviar, sair } from "./apoio/conta";

// O primeiro acesso (S2-01): docs/features/ql-01-conta.feature, regra "o primeiro acesso
// pode ser pulado e deixa de aparecer ao registrar 3 obras ou uma conclusão". A busca é simulada, como em busca.spec.ts;
// o adicionar grava de verdade no Supabase local.

function resultado(id: string, midia: string, titulo: string, ano: number) {
  return { id, midia, titulo, tituloOriginal: null, ano, autoria: null, capa: null, nota: null };
}

// Os ids no formato que a busca dá a cada fonte: o banco só aceita esses (QL-03).
const DUNA = [
  resultado("tmdb-filme-438631", "filme", "Duna", 2021),
  resultado("tmdb-serie-90228", "serie", "Duna: A Profecia", 2024),
  resultado("ol-OL893415W", "livro", "Duna", 1965),
];

async function simularABusca(page: Page) {
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: DUNA, foraDoAr: [] } }));
}

async function adicionar(page: Page, nome: string) {
  const campo = page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });
  if ((await campo.inputValue()) !== "duna") await campo.fill("duna");
  await page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: `Adicionar ${nome} ao backlog` }).click();
}

const REGRAS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

async function violacoes(page: Page) {
  // As capas entram com uma animação curta: o axe mediria o contraste no meio dela.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animacao) => animacao.effect?.getComputedTiming().iterations !== Infinity)
        .map((animacao) => animacao.finished.catch(() => undefined)),
    ),
  );
  await esperarOEfeitoDaFita(page);
  // Depois de uma gravação, o Next tira e põe o título: num computador lento, o axe cairia no meio.
  await esperarOTitulo(page);
  const resultado = await new AxeBuilder({ page }).withTags(REGRAS).analyze();
  return resultado.violations.map((violacao) => ({ regra: violacao.id, onde: violacao.nodes.map((no) => no.target.join(" ")) }));
}

test("primeiro acesso: adicionar 2, sair, voltar e completar os 3 até o Início", { tag: "@celular" }, async ({ page }) => {
  // A jornada é longa: cria a conta, adiciona 3, sai e entra de novo. No celular, com outro teste
  // da mesma tela rodando junto, passou dos 30 s (09/12/2026); slow dá 90 s, sem repetir.
  test.slow();
  const email = await criarContaConfirmada(page, emailNovo(), { primeiroAcesso: "ficar" });
  await simularABusca(page);
  const vagas = page.getByRole("list", { name: "Obras na estante" }).getByRole("listitem");

  await test.step("sem nenhum item, a estante começa vazia", async () => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("O que vai na sua estante?");
    await expect(page.getByText("0 na estante")).toBeVisible();
    await expect(vagas).toHaveCount(0);
  });

  await test.step("só o caminho para o Início desvia: o Backlog abre direto", async () => {
    await page.goto("/backlog");
    await expect(page).toHaveURL(/\/backlog$/);
    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/primeiro-acesso$/);
    await esperarResponder(page, ".primeira-locacao");
    await page.getByRole("button", { name: "Começar", exact: true }).click();
    await page.getByRole("button", { name: "Agora não" }).click();
  });

  await test.step("adicionar 2 títulos e poder continuar", async () => {
    await adicionar(page, "Duna (filme)");
    await expect(page.getByText("1 na estante")).toBeVisible();
    await adicionar(page, "Duna: A Profecia (série)");
    await expect(page.getByText("2 na estante")).toBeVisible();
    await expect(page.getByRole("button", { name: "Continuar" })).toBeVisible();
    expect(await violacoes(page)).toEqual([]);
  });

  await test.step("sair no meio e entrar de novo: volta com os dois títulos guardados", async () => {
    await sair(page);
    await expect(page).toHaveURL(/\/entrar$/);
    await preencherEEnviar(page, email, "Entrar");
    await expect(page).toHaveURL(/\/primeiro-acesso$/);
    await expect(page.getByText("2 na estante")).toBeVisible();
    await expect(vagas).toHaveText([/Duna.*Filme/, /Duna: A Profecia.*Série/]);
  });

  await test.step("o terceiro mantém a escolha de continuar", async () => {
    await adicionar(page, "Duna (livro)");
    await expect(page.getByText("3 na estante")).toBeVisible();
    await expect(page.getByRole("button", { name: "Agora não" })).toHaveCount(0);
    // A pessoa não é levada sozinha: continua aqui até escolher.
    await expect(page).toHaveURL(/\/primeiro-acesso$/);
  });

  await test.step("o Balconista indica só o livro e Começar o leva para o Início", async () => {
    await page.getByRole("button", { name: "Continuar" }).click();
    await expect(page.getByRole("heading", { name: "O que combina com hoje?" })).toBeVisible();
    await page.getByRole("button", { name: "Livros" }).click();
    await page.getByRole("button", { name: "Até 30 min" }).click();
    await expect(page.getByRole("status")).toContainText("1 obra combina");
    expect(await violacoes(page)).toEqual([]);
    await page.getByRole("button", { name: "Escolher pra mim" }).click();
    await expect(page.getByRole("heading", { name: "Duna", exact: true })).toBeVisible();
    await expect(page.getByText("Ler até 30 min")).toBeVisible();
    expect(await violacoes(page)).toEqual([]);
    await page.getByRole("button", { name: "Começar", exact: true }).click();
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(page.getByRole("heading", { name: "Início", level: 1 })).toBeVisible();
    await expect(page.getByRole("region", { name: "Em andamento" })).toContainText("Duna");
    // As duas barras (a estante e a de fitas) estão na página, e o CSS esconde a da outra tela.
    // toHaveCount espera o CSS chegar: antes dele, as duas aparecem.
    await expect(page.getByRole("navigation", { name: "Principal" })).toHaveCount(1);
  });
});

test("primeiro acesso: o Agora não leva ao Início com o convite, e o pedido não volta", async ({ page }) => {
  // O ajudante escolhe "Agora não" no primeiro acesso e confere que chegou ao Início.
  const email = await criarContaConfirmada(page);

  await test.step("o Início convida a buscar o primeiro título", async () => {
    await expect(page.getByRole("heading", { name: "Sua estante está vazia" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Buscar meu primeiro título" })).toHaveAttribute("href", "/busca");
    expect(await violacoes(page)).toEqual([]);
  });

  await test.step("nas próximas entradas, direto para o Início", async () => {
    await sair(page);
    await expect(page).toHaveURL(/\/entrar$/);
    await preencherEEnviar(page, email, "Entrar");
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(page.getByRole("heading", { name: "Sua estante está vazia" })).toBeVisible();
  });
});

// Achado da revisão integrada de 08/12/2026: num notebook de 1366×768, o aviso de "entrou no
// backlog" ficava por cima do resultado seguinte. Como o aviso não some com o mouse em cima
// (WCAG 2.2.1), quem mirava o "Adicionar" parava sobre ele, e o clique nunca chegava ao botão.
test("primeiro acesso: num notebook, o aviso de adicionado não cobre o resultado seguinte", async ({ page }) => {
  // Arrange
  await page.setViewportSize({ width: 1366, height: 768 });
  await criarContaConfirmada(page, emailNovo(), { primeiroAcesso: "ficar" });
  const witcher = resultado("igdb-1942", "jogo", "The Witcher 3: Wild Hunt", 2015);
  await page.route("**/api/busca?**", (rota) => {
    const termo = new URL(rota.request().url()).searchParams.get("q") ?? "";
    return rota.fulfill({ json: { resultados: termo.includes("witcher") ? [witcher] : [DUNA[2]], foraDoAr: [] } });
  });
  const campo = page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" });
  await campo.fill("duna");
  await esperarGravar(page, () => page.getByRole("button", { name: "Adicionar Duna (livro) ao backlog" }).click());

  // Act
  await campo.fill("witcher");
  const fita = page.getByRole("list", { name: "Fitas encontradas" }).getByRole("listitem").filter({ hasText: "The Witcher 3" });
  await expect(fita.getByRole("button", { name: "Adicionar The Witcher 3: Wild Hunt (jogo) ao backlog" })).toBeVisible();

  // Assert
  const aviso = page.getByText("Duna entrou no backlog como Quero.");
  await expect(aviso).toBeVisible();
  const caixaDoAviso = (await page.locator(".aviso-do-backlog").boundingBox())!;
  const caixaDaFita = (await fita.boundingBox())!;
  const sobrepoe =
    caixaDoAviso.x < caixaDaFita.x + caixaDaFita.width &&
    caixaDaFita.x < caixaDoAviso.x + caixaDoAviso.width &&
    caixaDoAviso.y < caixaDaFita.y + caixaDaFita.height &&
    caixaDaFita.y < caixaDoAviso.y + caixaDoAviso.height;
  expect(sobrepoe, `o aviso (${JSON.stringify(caixaDoAviso)}) cobre a fita (${JSON.stringify(caixaDaFita)})`).toBe(false);
});

// Decidido em 09/12/2026, depois da revisão integrada: quem já concluiu um item não vê mais o
// pedido, e desmarcar a única conclusão o traz de volta.
test("primeiro acesso: concluir um item antes dos 3 libera o Início, e desmarcar traz o pedido de volta", async ({ page }) => {
  test.slow();
  await criarContaConfirmada(page, emailNovo(), { primeiroAcesso: "ficar" });
  await simularABusca(page);
  await esperarGravar(page, () => adicionar(page, "Duna (filme)"));
  await esperarGravar(page, () => adicionar(page, "Duna (livro)"));
  await expect(page.getByText("2 na estante")).toBeVisible();

  await test.step("com 2 itens e nenhum concluído, o Início ainda desvia", async () => {
    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/primeiro-acesso$/);
  });

  await test.step("depois de concluir o livro, o Início abre", async () => {
    await page.goto("/backlog/ol-OL893415W");
    await esperarGravar(page, () => mudarStatusPara(page, "Concluído"));
    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/inicio$/);
    await expect(page.getByRole("heading", { level: 1 })).not.toHaveText("O que você quer ver, jogar ou ler?");
  });

  await test.step("desmarcar a única conclusão traz a estante de volta com dois itens", async () => {
    await page.goto("/backlog/ol-OL893415W");
    await desmarcarAConclusao(page);
    await page.goto("/inicio");
    await expect(page).toHaveURL(/\/primeiro-acesso$/);
    await expect(page.getByText("2 na estante")).toBeVisible();
  });
});

test("primeira locação: convite sobrevive à confirmação em outra janela, sem pedir amizade", { tag: "@celular" }, async ({ page, browser }) => {
  test.slow();
  // O link e os dois cadastros são do Supabase local do teste.
  const autor = "autor_" + Math.random().toString(36).slice(2, 11);
  await criarContaConfirmada(page);
  await page.goto("/perfil");
  await page.getByRole("region", { name: "Cartão de identidade" }).getByRole("button", { name: "Editar perfil" }).click();
  const editar = page.getByRole("dialog", { name: "Editar perfil" });
  await editar.getByLabel("Nome de usuário").fill(autor);
  await editar.getByRole("button", { name: "Salvar" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Perfil atualizado." })).toBeVisible();
  await page.goto("/inicio/amigos");
  await page.getByRole("button", { name: /^Adicionar amigos/ }).click();
  await page.getByRole("dialog", { name: "Adicionar amigos" }).getByRole("button", { name: /Convidar amigos/ }).click();
  const convite = page.getByRole("dialog", { name: "Convidar amigos" });
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"], { origin: new URL(page.url()).origin });
  await convite.getByRole("button", { name: "Copiar link" }).click();
  await expect(convite.getByText("Link copiado")).toBeVisible();
  const caminho = await page.evaluate(() => navigator.clipboard.readText());
  expect(caminho.startsWith(new URL("/inicio/amigos/convite/", page.url()).href)).toBe(true);
  await page.goto("/perfil");
  await sair(page);
  await expect(page).toHaveURL(/\/entrar$/);
  const email = emailNovo();
  await page.goto(caminho);
  await page.getByRole("link", { name: "Criar conta" }).click();
  await expect(page.getByText(/Seu convite de amizade/)).toBeVisible();
  await preencherEEnviar(page, email, "Criar conta");
  await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();
  const outra = await browser.newPage({ viewport: page.viewportSize()! });
  try {
    await outra.goto(await linkDoEmail(email));
    await expect(outra.getByRole("heading", { name: "Sua estante começa aqui." })).toBeVisible();
    await esperarResponder(outra, ".primeira-locacao");
    await expect(outra.getByRole("button", { name: "Seguir sem convite" })).toBeVisible();
    await outra.getByRole("button", { name: "Começar", exact: true }).click();
    await outra.getByRole("button", { name: "Agora não" }).click();
    await expect(outra.getByRole("button", { name: "Seguir sem convite" })).toBeVisible();
    await outra.getByRole("button", { name: "Escolher nome para ver o convite" }).click();
    const campo = outra.getByRole("textbox", { name: "Nome de usuário" });
    await campo.fill("@admin");
    await outra.getByRole("button", { name: "Continuar" }).click();
    await expect(outra.getByRole("main").getByRole("alert")).toContainText("reservado");
    const usuario = "teste_" + Math.random().toString(36).slice(2, 11);
    await campo.fill("@" + usuario);
    await outra.getByRole("button", { name: "Livro", exact: true }).click();
    await outra.getByRole("button", { name: "Continuar" }).click();
    await expect(outra.getByRole("searchbox")).toBeVisible();
    await outra.reload();
    await esperarResponder(outra, ".primeira-locacao");
    await outra.getByRole("button", { name: "Ver convite" }).click();
    await expect(outra).toHaveURL(caminho, { timeout: 15000 });
    const receber = outra.getByRole("dialog", { name: "Convite", exact: true });
    await expect(receber.getByText("@" + autor, { exact: true })).toBeVisible();
    await expect(receber.getByRole("button", { name: "Enviar pedido" })).toBeVisible();
    await outra.goto("/perfil");
    await expect(outra.getByText("@" + usuario, { exact: true }).first()).toBeVisible();
    await outra.goto("/inicio");
    await expect(outra).toHaveURL(/\/inicio$/);
  } finally {
    await outra.close();
  }
});

test("primeiro acesso: voltar à avaliação depois de confirmar em outro aparelho @celular", async ({ page, browser }) => {
  test.slow();
  const email = emailNovo();
  const caminho = "/obra/tmdb-filme-603";
  await page.goto(caminho);
  await esperarResponder(page, ".ql-avaliacoes .create");
  await page.getByRole("button", { name: "Escrever avaliação" }).click();
  await page.getByRole("link", { name: "Entrar no Quest Log" }).click();
  const cadastro = page.getByRole("link", { name: "Criar conta" });
  await expect(cadastro).toHaveAttribute("href", "/criar-conta?proximo=" + encodeURIComponent(caminho + "?escrever=1"));
  await cadastro.click();
  await expect(page.getByText(/Depois do primeiro acesso/)).toBeVisible();
  await preencherEEnviar(page, email, "Criar conta");
  await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();
  const outra = await browser.newPage({ viewport: page.viewportSize()! });
  try {
    await outra.goto(await linkDoEmail(email));
    await outra.waitForURL(/\/primeiro-acesso$/);
    await esperarResponder(outra, ".primeira-locacao");
    await outra.getByRole("button", { name: "Começar", exact: true }).click();
    await outra.getByRole("button", { name: "Agora não" }).click();
    await simularABusca(outra);
    await adicionar(outra, "Duna (livro)");
    await expect(outra.getByText("1 na estante")).toBeVisible();
    await outra.getByRole("button", { name: "Continuar", exact: true }).click();
    await outra.getByRole("button", { name: "Pular", exact: true }).click();
    await expect(outra.getByRole("dialog", { name: "Escrever avaliação" })).toBeVisible({ timeout: 15000 });
    await expect(outra).toHaveURL(caminho);
    await outra.keyboard.press("Escape");
    await outra.goto("/inicio");
    await expect(outra.getByRole("heading", { name: "Início", exact: true })).toBeVisible();
  } finally {
    await outra.close();
  }
});

test("primeiro acesso: Agora não também retorna à obra, sem criar uma avaliação", async ({ page }) => {
  const email = emailNovo();
  const caminho = "/obra/tmdb-filme-603";
  await page.goto(caminho);
  await page.getByRole("link", { name: "Entrar para adicionar ao backlog" }).click();
  const cadastro = page.getByRole("link", { name: "Criar conta" });
  await expect(cadastro).toHaveAttribute("href", "/criar-conta?proximo=" + encodeURIComponent(caminho));
  await cadastro.click();
  await expect(page.getByText(/Depois do primeiro acesso/)).toBeVisible();
  await preencherEEnviar(page, email, "Criar conta");
  await expect(page.getByRole("heading", { name: "Confirme seu e-mail" })).toBeVisible();
  await page.goto(await linkDoEmail(email));
  await esperarResponder(page, ".primeira-locacao");
  await page.getByRole("button", { name: "Agora não" }).click();
  await expect(page).toHaveURL(caminho, { timeout: 15000 });
  await expect(page.getByRole("button", { name: "Escrever avaliação" })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});
