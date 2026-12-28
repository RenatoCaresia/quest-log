import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { criarContaConfirmada } from "./apoio/conta";
import { esperarOEfeitoDaFita } from "./apoio/backlog";
import { darXp } from "./apoio/banco";

// A barra do app no navegador de verdade: docs/features/s2-02-barra-do-app.feature.
const CELULAR = { width: 390, height: 844 };

/** O campo de busca da barra do celular todo à vista: o ALTURA_DO_CAMPO de src/lib/navegacao/barra.ts. */
const ALTURA_DO_CAMPO = 56;

type Carretel = { fita: string; lado: "esquerda" | "direita"; animacao: string; estado: string; angulo: number };

/** Os oito carretéis da barra: a fita, o lado, a animação do disco, se ela roda e o ângulo dele agora. */
function carreteis(page: Page): Promise<Carretel[]> {
  return page.locator("nav[aria-label=Principal] .fita-link").evaluateAll((links) =>
    links.flatMap((link) =>
      [...link.querySelectorAll<SVGGElement>(".vhs-esquerda-rotor, .vhs-direita-rotor")].map((disco) => {
        const estilo = getComputedStyle(disco);
        const matriz = new DOMMatrix(estilo.transform === "none" ? undefined : estilo.transform);
        return {
          fita: link.querySelector(".fita-tecla")?.textContent ?? "",
          lado: disco.classList.contains("vhs-esquerda-rotor") ? ("esquerda" as const) : ("direita" as const),
          animacao: estilo.animationName,
          estado: estilo.animationPlayState,
          angulo: Math.round((Math.atan2(matriz.b, matriz.a) * 180) / Math.PI),
        };
      }),
    ),
  );
}

/** As fitas cujos carretéis estão girando agora. */
async function fitasGirando(page: Page) {
  return (await carreteis(page)).filter((carretel) => carretel.estado === "running").map((carretel) => `${carretel.fita} ${carretel.lado}`);
}

/** O ângulo dos dois carretéis de uma fita. */
async function angulos(page: Page, fita: string) {
  return (await carreteis(page)).filter((carretel) => carretel.fita === fita).map((carretel) => carretel.angulo);
}

test("barra: a posição muda em 768 px", async ({ page }) => {
  await criarContaConfirmada(page);
  const principal = page.getByRole("navigation", { name: "Principal" });

  // Valores-limite: um abaixo (767), o limite (768) e um acima (769).
  for (const [largura, fitas] of [
    [767, true],
    [768, false],
    [769, false],
  ] as const) {
    await test.step(`${largura} px: ${fitas ? "fitas embaixo" : "estante em cima"}`, async () => {
      await page.setViewportSize({ width: largura, height: 800 });
      // Só a barra de fitas tem o Perfil como fita; a estante tem o chip do perfil.
      await expect(principal.getByRole("link", { name: "Perfil" })).toHaveCount(fitas ? 1 : 0);
      await expect(page.getByRole("link", { name: /Seu perfil/ })).toBeVisible({ visible: !fitas });
    });
  }
});

test("barra: no celular, só o desenho encolhe e o primeiro toque já navega", { tag: "@celular" }, async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  // A conta nova pode ter pouco conteúdo. Reserve espaço para a rolagem sem depender do catálogo.
  await page.addStyleTag({ content: "body { min-height: 200vh !important; }" });
  const barra = page.getByRole("navigation", { name: "Principal" });
  const backlog = barra.getByRole("link", { name: "Backlog" });
  const fita = backlog.locator(".fita");
  const alvo = await backlog.boundingBox();
  const medir = () => fita.evaluate((el) => el.getBoundingClientRect().width);
  const largura = await medir();

  await page.evaluate(() => window.scrollTo(0, 200));
  await expect.poll(medir).toBeCloseTo(largura * 0.96, 1);
  expect(await backlog.boundingBox()).toEqual(alvo);
  await expect(backlog.locator(".fita-tecla")).toHaveCSS("font-size", "12px");
  await expect(barra.getByRole("button", { name: "Mostrar a busca" })).toHaveCSS("height", "44px");

  await page.evaluate(() => window.scrollBy(0, -80));
  await expect.poll(medir).toBeCloseTo(largura, 1);

  await page.evaluate(() => window.scrollBy(0, 100));
  await expect.poll(medir).toBeCloseTo(largura * 0.96, 1);
  if (test.info().project.use.hasTouch) await backlog.tap();
  else await backlog.click();
  await expect(page).toHaveURL(/\/backlog$/);
  await expect(backlog).toHaveAttribute("aria-current", "page");
  await expect.poll(medir).toBeCloseTo(largura, 1);
});

test("barra: no celular, tocar e arrastar trocam de tela", { tag: "@celular" }, async ({ page }) => {
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  const barra = page.getByRole("navigation", { name: "Principal" });

  await test.step("no Início, a fita do Início está inserida", async () => {
    await expect(barra.getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  });

  await test.step("tocar na fita do Backlog abre o Backlog, com o efeito", async () => {
    await barra.getByRole("link", { name: "Backlog" }).click();
    await expect(page).toHaveURL(/\/backlog$/);
    await expect(barra.getByRole("link", { name: "Backlog" })).toHaveAttribute("aria-current", "page");
    // O "▶ PLAY" aparece, mas o leitor de tela não o lê.
    await expect(page.locator(".osd-play")).toHaveAttribute("aria-hidden", "true");
  });

  await test.step("arrastar o dedo até Quests e soltar abre Quests", async () => {
    const inicio = await barra.getByRole("link", { name: "Início" }).boundingBox();
    const quests = await barra.getByRole("link", { name: "Quests" }).boundingBox();
    if (!inicio || !quests) throw new Error("A barra de fitas não apareceu.");
    await page.mouse.move(inicio.x + inicio.width / 2, inicio.y + 30);
    await page.mouse.down();
    await page.mouse.move(quests.x + quests.width / 2, quests.y + 30, { steps: 8 });
    await page.mouse.up();
    await expect(page).toHaveURL(/\/quests$/);
  });

  await test.step("com o teclado, a fita do Início abre com o Enter", async () => {
    await barra.getByRole("link", { name: "Início" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/\/inicio$/);
  });

  await test.step("o Sair fica na tela do Perfil", async () => {
    await barra.getByRole("link", { name: "Perfil" }).click();
    await expect(page).toHaveURL(/\/perfil$/);
    await expect(page.getByRole("button", { name: "Sair" })).toBeVisible();
  });
});

test("barra: no computador, as teclas do deck travam, afundam e mudam com a largura", async ({ page }) => {
  // Sem animação, a posição de cada tampa pode ser lida na hora.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 800 });
  await criarContaConfirmada(page);
  const deck = page.getByRole("navigation", { name: "Principal" });
  const inicio = deck.getByRole("link", { name: "Início" });
  const backlog = deck.getByRole("link", { name: "Backlog" });
  const descida = (tecla: typeof inicio) =>
    tecla.locator(".tecla-tampa").evaluate((tampa) => new DOMMatrix(getComputedStyle(tampa).transform).m42);

  await test.step("a tampa ocupa a tecla inteira, com a frente embaixo", async () => {
    // Bug de 04/12/2026: outra regra .tecla (as dicas de teclado do painel da busca)
    // encolhia a tecla para 22 px de altura e a tampa para o tamanho do texto.
    for (const tecla of [inicio, backlog]) {
      const caixa = await tecla.boundingBox();
      const tampa = await tecla.locator(".tecla-tampa").boundingBox();
      expect(caixa?.width).toBe(136);
      expect(caixa?.height).toBe(47);
      expect(tampa?.width).toBe(136);
      expect(tampa?.height).toBe(36);
    }
  });

  await test.step("no Início, a tecla do Início fica travada embaixo", async () => {
    await expect(inicio).toHaveAttribute("aria-current", "page");
    await expect(inicio).toHaveAttribute("data-travada", "true");
    expect(await descida(inicio)).toBe(6);
    expect(await descida(backlog)).toBe(0);
  });

  await test.step("com o mouse em cima, o Backlog cede um pouco", async () => {
    await backlog.hover();
    expect(await descida(backlog)).toBe(1);
  });

  await test.step("segurando o clique, o Backlog vai até o fundo", async () => {
    await page.mouse.down();
    expect(await descida(backlog)).toBe(9);
  });

  await test.step("ao soltar, o Backlog trava e abre, e o Início sobe", async () => {
    await page.mouse.up();
    await expect(page).toHaveURL(/\/backlog$/);
    await expect(backlog).toHaveAttribute("aria-current", "page");
    await expect(backlog).toHaveAttribute("data-travada", "true");
    await expect(inicio).not.toHaveAttribute("data-travada");
    expect(await descida(inicio)).toBe(0);
  });

  // Valores-limite das larguras: um abaixo e o limite de cada faixa.
  for (const [largura, nomeNaTecla] of [
    [1280, true],
    [1279, true],
    [1024, true],
    [1023, false],
    [768, false],
  ] as const) {
    await test.step(`${largura} px: o nome ${nomeNaTecla ? "na tecla" : "no painel, embaixo"}`, async () => {
      await page.setViewportSize({ width: largura, height: 800 });
      await expect(backlog.locator(".tecla-legenda")).toBeVisible({ visible: !nomeNaTecla });
      // Fora da tecla, o nome fica num quadradinho de 1 px, recortado: só o leitor de tela o acha.
      const nome = await backlog.locator(".tecla-nome").boundingBox();
      if (nomeNaTecla) expect(nome?.width).toBeGreaterThan(20);
      else expect(nome?.width).toBeLessThanOrEqual(1);
      // O leitor de tela ouve o nome uma vez só, em qualquer largura.
      await expect(backlog).toHaveAccessibleName("Backlog");
    });
  }

  await test.step("em 900 px, a barra passa no axe", async () => {
    await page.setViewportSize({ width: 900, height: 800 });
    await expect(page.getByRole("link", { name: /Seu perfil/ })).toBeVisible();
    await esperarOEfeitoDaFita(page);
    const resultado = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(resultado.violations.map((violacao) => violacao.id)).toEqual([]);
  });
});

// O XP cresce no chip do perfil, e o campo da busca encolhe para ele caber: a barra não quebra em duas linhas.
// Antes, a partir de 10.000 XP, ela quebrava numa tela de 1280 px (docs/backlog/QL-13.md). Abaixo de 1280 px,
// a barra já ia para duas linhas antes disso, como o cabeçalho prevê.
test("barra: em 1280 px, o chip com um XP de cinco e de seis algarismos cabe na mesma linha", async ({ page }) => {
  // Cria a conta e recarrega três vezes, com o XP gravado direto no banco: sozinho, leva uns 18 s.
  test.slow();

  // Arrange
  const email = await criarContaConfirmada(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  const chip = page.getByRole("link", { name: /^Seu perfil/ });
  const deck = page.getByRole("navigation", { name: "Principal" });

  for (const [somar, total] of [
    [9_900, "9.900 XP"],
    [100, "10.000 XP"],
    [116_600, "126.600 XP"],
  ] as const) {
    darXp(email, somar);
    await page.reload();
    await test.step(total, async () => {
      // Act
      await expect(chip).toContainText(total);

      // Assert
      const [doChip, doDeck] = await Promise.all([chip.boundingBox(), deck.boundingBox()]);
      const meio = (caixa: typeof doChip) => caixa!.y + caixa!.height / 2;
      expect(Math.abs(meio(doChip) - meio(doDeck))).toBeLessThan(24);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1280);
    });
  }
});

// O tremor empurra o conteúdo 2 px para a direita. No celular, isso alargava a página por um instante, o navegador
// encolhia tudo para caber, e quem voltava da ficha parava 2 px fora do ponto (achado no CI em 23/12/2026).
test("barra: o tremor da troca de tela não alarga a página", { tag: "@celular" }, async ({ page }) => {
  // Arrange: cada animação do efeito para no ponto mais à direita, aos 35%.
  await criarContaConfirmada(page);
  await page.goto("/inicio");
  await page.addStyleTag({ content: ".sintonia-a { animation-play-state: paused !important; animation-delay: -0.14s !important; animation-timing-function: linear !important; }" });
  // Act
  await page.getByRole("link", { name: "Quests", exact: true }).click();
  await expect(page).toHaveURL(/\/quests$/);
  // Assert
  const conteudo = page.locator(".sintonia-a");
  await expect.poll(() => conteudo.evaluate((elemento) => new DOMMatrix(getComputedStyle(elemento).transform).e)).toBeCloseTo(2, 1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test("barra: quem pede menos movimento troca de tela sem o efeito", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  // O app manda o fuso assim que o JavaScript assume a página: antes disso, um toque se perde.
  const carregada = page.waitForResponse((resposta) => new URL(resposta.url()).pathname === "/api/fuso");
  await page.goto("/inicio");
  await carregada;

  await page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Backlog" }).click();
  await expect(page).toHaveURL(/\/backlog$/);
  await expect(page.locator(".osd-play")).toBeHidden();
  await expect(page.locator(".faixa-de-tracking")).toBeHidden();

  // O campo de busca aparece sem deslizar.
  await page.getByRole("button", { name: "Mostrar a busca" }).click();
  expect(await page.locator(".gaveta-da-busca").evaluate((gaveta) => getComputedStyle(gaveta).transitionDuration)).toBe("0s");
  await expect.poll(() => alturaDoCampo(page)).toBe(ALTURA_DO_CAMPO);
});

// Os carretéis do pacote quest-log-vhs-360 (11/12/2026): só os da fita da tela atual giram; os da
// fita que sai param onde estavam, e voltam a girar dali quando ela volta.
test("barra: no celular, só os dois carretéis da fita atual giram, e os outros param onde estavam", async ({ page }) => {
  test.slow();
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  const barra = page.getByRole("navigation", { name: "Principal" });

  await test.step("aberto direto no Backlog, só os carretéis do Backlog giram", async () => {
    await page.goto("/backlog");
    await expect(barra.getByRole("link", { name: "Backlog" })).toHaveAttribute("aria-current", "page");
    await expect.poll(() => fitasGirando(page)).toEqual(["Backlog esquerda", "Backlog direita"]);
    // Eles saem do lugar: o da esquerda dá uma volta em 9 s, e o da direita, em 6 s.
    await expect.poll(async () => (await angulos(page, "Backlog")).every((angulo) => angulo !== 0)).toBe(true);
  });

  let paradosEm: number[] = [];
  await test.step("no Início, os do Início giram, e os do Backlog param onde estavam", async () => {
    await barra.getByRole("link", { name: "Início" }).click();
    await expect(page).toHaveURL(/\/inicio$/);
    await expect.poll(() => fitasGirando(page)).toEqual(["Início esquerda", "Início direita"]);
    paradosEm = await angulos(page, "Backlog");
    expect(paradosEm.every((angulo) => angulo !== 0)).toBe(true);
    // Um quarto de volta da direita leva 1,5 s: em meio segundo, um carretel girando sairia do lugar.
    await page.waitForTimeout(500);
    expect(await angulos(page, "Backlog")).toEqual(paradosEm);
  });

  await test.step("de volta ao Backlog, os do Backlog voltam a girar de onde pararam", async () => {
    await barra.getByRole("link", { name: "Backlog" }).click();
    await expect(page).toHaveURL(/\/backlog$/);
    await expect.poll(() => fitasGirando(page)).toEqual(["Backlog esquerda", "Backlog direita"]);
    await expect.poll(async () => (await angulos(page, "Backlog")).some((angulo, lado) => angulo !== paradosEm[lado])).toBe(true);
  });
});

test("barra: quem pede menos movimento vê os carretéis parados", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);

  await expect(page.getByRole("navigation", { name: "Principal" }).getByRole("link", { name: "Início" })).toHaveAttribute("aria-current", "page");
  const todos = await carreteis(page);
  expect(todos).toHaveLength(8);
  expect(todos.filter((carretel) => carretel.animacao !== "none")).toEqual([]);
  expect(todos.filter((carretel) => carretel.angulo !== 0)).toEqual([]);
});

/** Quantos px do campo de busca da barra estão à vista. */
function alturaDoCampo(page: Page) {
  return page.locator(".gaveta-da-busca").evaluate((gaveta) => Math.round(gaveta.getBoundingClientRect().height));
}

// A linha da busca (14/12/2026): critérios em docs/features/s2-02-barra-do-app.feature.
test("barra: no celular, a linha mostra o campo com um toque ou um arrasto, e o campo leva à Busca", { tag: "@celular" }, async ({ page }) => {
  test.slow();
  await page.setViewportSize(CELULAR);
  await criarContaConfirmada(page);
  await page.route("**/api/busca?**", (rota) =>
    rota.fulfill({
      json: {
        resultados: [{ id: "tmdb-filme-438631", midia: "filme", titulo: "Duna", tituloOriginal: null, ano: 2021, autoria: null, capa: null, nota: null }],
        foraDoAr: [],
      },
    }),
  );
  const barra = page.getByRole("navigation", { name: "Principal" });
  const campo = barra.getByRole("searchbox", { name: "Buscar filme, série, jogo ou livro" });
  const linha = barra.locator(".linha-da-busca");

  await test.step("no Início, só a linha, com o campo escondido", async () => {
    await expect(barra.getByRole("button", { name: "Mostrar a busca" })).toHaveAttribute("aria-expanded", "false");
    expect(await alturaDoCampo(page)).toBe(0);
  });

  await test.step("tocar na linha mostra o campo, sem o teclado e sem sair do Início", async () => {
    await linha.click();
    await expect.poll(() => alturaDoCampo(page)).toBe(ALTURA_DO_CAMPO);
    await expect(barra.getByRole("button", { name: "Esconder a busca" })).toHaveAttribute("aria-expanded", "true");
    await expect(campo).not.toBeFocused();
    await expect(linha.locator("svg")).toHaveAttribute("width", "21");
    await expect(barra.locator(".campo-da-barra svg")).toHaveCount(0);
    expect((await campo.boundingBox())!.y).toBeGreaterThan(CELULAR.height / 2);
    await expect(page).toHaveURL(/\/inicio$/);
  });

  await test.step("tocar no alto da faixa de 44 px, acima do aparelho, esconde o campo", async () => {
    const caixa = (await linha.boundingBox())!;
    expect(Math.round(caixa.height)).toBe(44);
    await page.mouse.click(caixa.x + caixa.width / 2, caixa.y + 4);
    await expect.poll(() => alturaDoCampo(page)).toBe(0);
  });

  await test.step("arrastar a linha para cima mostra o campo, e para baixo esconde", async () => {
    const caixa = (await linha.boundingBox())!;
    const x = caixa.x + caixa.width / 2;
    const y = caixa.y + caixa.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 40, { steps: 8 });
    await page.mouse.up();
    await expect.poll(() => alturaDoCampo(page)).toBe(ALTURA_DO_CAMPO);
    const aberta = (await linha.boundingBox())!;
    await page.mouse.move(x, aberta.y + aberta.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, aberta.y + aberta.height / 2 + 40, { steps: 8 });
    await page.mouse.up();
    await expect.poll(() => alturaDoCampo(page)).toBe(0);
  });

  await test.step("tocar no campo abre a Busca, com o cursor nele", async () => {
    await linha.click();
    await expect.poll(() => alturaDoCampo(page)).toBe(ALTURA_DO_CAMPO);
    await campo.click();
    await expect(page).toHaveURL(/\/busca$/);
    await expect(campo).toBeFocused();
    await expect(campo).toHaveAttribute("aria-current", "page");
    await expect.poll(async () => (await campo.boundingBox())!.y).toBeLessThan(60);
    await expect(campo).toHaveValue("");
    await expect(barra.locator("a[aria-current=page]")).toHaveCount(0);
  });

  await test.step("o que se digita busca, e a página não tem outro campo", async () => {
    await page.keyboard.type("duna");
    await expect(page.getByRole("button", { name: "Adicionar Duna (filme) ao backlog" })).toBeVisible();
    await expect(page.getByRole("searchbox")).toHaveCount(1);
  });

  await test.step("ao confirmar ou limpar, o campo continua no topo", async () => {
    await campo.press("Enter");
    await expect(campo).not.toBeFocused();
    await expect(campo).toHaveValue("duna");
    expect((await campo.boundingBox())!.y).toBeLessThan(60);
    await barra.getByRole("button", { name: "Limpar busca" }).click();
    await expect(campo).toHaveValue("");
    await expect(campo).toBeFocused();
    await campo.fill("duna");
  });

  await test.step("sair por uma fita esconde e limpa o campo, e a volta começa com o Em alta", async () => {
    await barra.getByRole("link", { name: "Início" }).click();
    await expect(page).toHaveURL(/\/inicio$/);
    await expect.poll(() => alturaDoCampo(page)).toBe(0);
    await linha.click();
    await expect(campo).toHaveValue("");
    await campo.click();
    await expect(page).toHaveURL(/\/busca$/);
    await expect(page.getByRole("heading", { name: "Em alta" })).toBeVisible();
    await barra.getByRole("button", { name: "Fechar a Busca" }).click();
    await expect(page).toHaveURL(/\/inicio$/);
    await expect.poll(() => alturaDoCampo(page)).toBe(0);
  });
});

// Bug visto pelo Renato num celular em 11/12/2026: com a carcaça nova, as fitas encostavam uma na
// outra. Em cada largura, sobra um vão de pelo menos 4 px entre uma fita e a vizinha.
test("barra: as fitas nunca encostam uma na outra, de 360 a 412 px", async ({ page }) => {
  await page.setViewportSize({ width: 412, height: 800 });
  await criarContaConfirmada(page);

  for (const largura of [360, 375, 390, 412]) {
    await test.step(`${largura} px`, async () => {
      await page.setViewportSize({ width: largura, height: 800 });
      const caixas = await page.locator("nav[aria-label=Principal] .fita").evaluateAll((fitas) =>
        fitas.map((fita) => {
          const caixa = fita.getBoundingClientRect();
          return { esquerda: caixa.left, direita: caixa.right };
        }),
      );
      const vaos = caixas.slice(1).map((caixa, i) => Math.round((caixa.esquerda - caixas[i].direita) * 10) / 10);
      expect(vaos.filter((vao) => vao < 4)).toEqual([]);
    });
  }
});

test("barra: as telas da conta não rolam para o lado em 360 px", { tag: "@celular" }, async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });

  for (const caminho of ["/", "/entrar", "/criar-conta", "/esqueci-a-senha"]) {
    await test.step(caminho, async () => {
      await page.goto(caminho);
      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sobra).toBe(0);
    });
  }
});

test("barra: no celular, nenhuma página rola para o lado e o Início passa no axe", { tag: "@celular" }, async ({ page }) => {
  // Cria a conta (uns 10 s), abre cinco páginas (uns 3 s cada) e passa o axe (uns 6 s): passava dos 30 s
  // por pouco num computador com dois testes ao mesmo tempo.
  test.slow();
  await page.setViewportSize({ width: 360, height: 800 });
  await criarContaConfirmada(page);

  for (const caminho of ["/inicio", "/backlog", "/busca", "/quests", "/perfil"]) {
    await test.step(caminho, async () => {
      await page.goto(caminho);
      const sobra = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(sobra).toBe(0);
    });
  }

  await page.goto("/inicio");
  await esperarOEfeitoDaFita(page);
  const resultado = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(resultado.violations.map((violacao) => violacao.id)).toEqual([]);
});
