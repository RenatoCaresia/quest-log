import { expect, type Locator, type Page } from "@playwright/test";
import { criarContaConfirmada } from "./conta";

const DUNA = { id: "ol-OL893415W", midia: "livro", titulo: "Duna", tituloOriginal: null, ano: 1965, autoria: "Frank Herbert", capa: null, nota: null };

/**
 * Uma conta nova com o livro "Duna" no backlog, adicionado pelo primeiro acesso, que tem o
 * campo de busca à vista no celular e no computador. A busca é simulada; o adicionar grava
 * de verdade no Supabase local.
 */
export async function contaComDuna(page: Page) {
  await criarContaConfirmada(page, undefined, { primeiroAcesso: "ficar" });
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: [DUNA], foraDoAr: [] } }));
  await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
  await esperarGravar(page, () => page.getByRole("list", { name: "Fitas encontradas" }).getByRole("button", { name: "Adicionar Duna (livro) ao backlog" }).click());
  await expect(page.getByText("1 na estante")).toBeVisible();
}

const HADES = { id: "igdb-113112", midia: "jogo", titulo: "Hades", tituloOriginal: null, ano: 2020, autoria: "Supergiant Games", capa: null, nota: null };

/**
 * Uma conta nova com "Duna" (livro) e "Hades" (jogo) no backlog, para os filtros (QL-04).
 * Uma busca só traz os dois, como em primeiro-acesso.spec.ts: buscar de novo no meio não
 * reabre a lista no computador. O adicionar grava de verdade no Supabase local.
 */
export async function contaComDunaEHades(page: Page) {
  await criarContaConfirmada(page, undefined, { primeiroAcesso: "ficar" });
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: [DUNA, HADES], foraDoAr: [] } }));
  await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
  const fitas = page.getByRole("list", { name: "Fitas encontradas" });
  await esperarGravar(page, () => fitas.getByRole("button", { name: "Adicionar Duna (livro) ao backlog" }).click());
  await expect(page.getByText("1 na estante")).toBeVisible();
  await esperarGravar(page, () => fitas.getByRole("button", { name: "Adicionar Hades (jogo) ao backlog" }).click());
  await expect(page.getByText("2 na estante")).toBeVisible();
}

/** Um resultado da busca simulada. */
export type ItemDaBuscaFalsa = {
  id: string;
  midia: "filme" | "serie" | "jogo" | "livro";
  titulo: string;
  tituloOriginal: string | null;
  ano: number | null;
  autoria: string | null;
  capa: null;
  nota: null;
};

const CONTADOR = ["1 na estante", "2 na estante", "3 na estante"];

/**
 * Uma conta nova com de um a três itens no backlog, adicionados pelo primeiro acesso, como em
 * contaComDunaEHades. Com três, o primeiro acesso termina, e o Início abre. A busca é
 * simulada; o adicionar grava de verdade no Supabase local. Devolve o e-mail da conta.
 */
export async function contaComOsItens(page: Page, itens: ItemDaBuscaFalsa[]) {
  const email = await criarContaConfirmada(page, undefined, { primeiroAcesso: "ficar" });
  await page.route("**/api/busca?**", (rota) => rota.fulfill({ json: { resultados: itens, foraDoAr: [] } }));
  await page.getByRole("searchbox", { name: "Filme, série, jogo ou livro" }).fill("duna");
  const fitas = page.getByRole("list", { name: "Fitas encontradas" });
  for (const [posicao, item] of itens.entries()) {
    const midia = { livro: "livro", serie: "série", jogo: "jogo", filme: "filme" }[item.midia];
    await esperarGravar(page, () => fitas.getByRole("button", { name: `Adicionar ${item.titulo} (${midia}) ao backlog` }).click());
    await expect(page.getByText(CONTADOR[posicao])).toBeVisible();
  }
  return email;
}

/**
 * Faz uma ação que grava pelo servidor (uma Server Action) e espera a resposta dele inteira. A
 * tela muda antes, de forma otimista: recarregar sem esperar pode trazer o que estava gravado
 * antes. A resposta chega aos poucos (os cabeçalhos, depois a página nova), e a tela só termina
 * a ação, com o aviso de XP e os botões de volta, depois do fim dela.
 */
export async function esperarGravar(page: Page, acao: () => Promise<void>, obra = "") {
  // Uma leitura que já estava a caminho, como a do feed ao fechar uma conversa, também é uma Server Action: numa
  // tela assim, o id da obra diz qual das respostas é a da gravação.
  const resposta = page.waitForResponse((r) => r.request().method() === "POST" && "next-action" in r.request().headers() && (r.request().postData() ?? "").includes(obra));
  await acao();
  await (await resposta).finished();
}

/**
 * Espera a página ter título antes de passar o axe. Depois de uma Server Action, o Next refaz a
 * página e tira o <title> do <head> para pô-lo de volta. Num computador rápido, as duas coisas
 * acontecem juntas; num lento, como o do CI, podem cair em momentos diferentes, e o axe veria a
 * página sem título (a regra document-title).
 */
export async function esperarOTitulo(page: Page) {
  await expect(page).toHaveTitle(/\S/);
}

/**
 * Espera o efeito de fita da troca de tela, o carregamento, a entrada do conteúdo e a comemoração de
 * concluir acabarem antes de passar o axe. Depois de uma troca, o "▶ PLAY" (EfeitoDeTroca) passa
 * 0,6 s por cima da página, esmaecendo, e o conteúdo toma o lugar do esqueleto aos poucos (.chegou):
 * o axe olharia as letras no meio do caminho; na comemoração, o nível novo cobre a tela.
 */
export async function esperarOEfeitoDaFita(page: Page) {
  await page.waitForFunction(
    () =>
      !document.querySelector(".comemoracao[data-animando]") &&
      // A página de antes continua escondida no documento, às vezes com o esqueleto dela.
      ![...document.querySelectorAll(".esqueleto")].some((esqueleto) => esqueleto.getClientRects().length > 0) &&
      [...document.querySelectorAll(".osd-play, .faixa-de-tracking, .chegou")].every((efeito) => efeito.getAnimations().every((animacao) => animacao.playState === "finished")),
  );
}

/**
 * Espera tudo parar de se mexer. O que gira sem fim, como os carretéis da barra, não conta. Para
 * medir uma parte da tela, use `medir`, que espera e mede de uma vez só.
 */
export async function esperarATelaParar(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((animacao) => animacao.playState !== "running" || animacao.effect?.getComputedTiming().endTime === Infinity),
  );
}

/**
 * A posição e o tamanho de uma parte da tela, com tudo parado. Use no lugar do boundingBox(): no meio
 * de uma animação, a posição é um número quebrado, e um botão de 48 px que cruza os 512 px da tela
 * mede 47,99997 ou 48,00003 (18/12/2026). A espera e a medida são um passo só, no navegador: entre as
 * duas, outra animação poderia começar.
 */
export async function medir(alvo: Locator) {
  for (;;) {
    const medida = await alvo.evaluate(async (elemento) => {
      // Se o React trocar o elemento durante a espera, ele é procurado de novo.
      while (elemento.isConnected) {
        const mexendo = document.getAnimations().some((animacao) => animacao.playState === "running" && animacao.effect?.getComputedTiming().endTime !== Infinity);
        const { x, y, width, height } = elemento.getBoundingClientRect();
        if (!mexendo && width > 0 && height > 0) return { x, y, width, height };
        await new Promise((proximo) => requestAnimationFrame(proximo));
      }
      return null;
    });
    if (medida) return medida;
  }
}

/** Escolhe um episódio na grade de "Corrigir episódio", na ficha da série, e salva. */
export async function corrigirEpisodioPara(page: Page, temporada: number, episodio: number) {
  const caixa = page.getByRole("region", { name: "Último visto" });
  await caixa.getByRole("button", { name: "Corrigir episódio" }).click();
  await caixa.getByRole("radio", { name: `Temporada ${temporada}`, exact: true }).check();
  const escolhido = caixa.getByRole("button", { name: new RegExp(`^Episódio ${episodio}(, visto)?$`) });
  await esperarGravar(page, () => escolhido.click());
}

/** Escolhe uma opção na fileira de status da ficha. */
export async function mudarStatusPara(page: Page, opcao: string) {
  await page.getByRole("list", { name: "Status" }).getByRole("button", { name: opcao, exact: true }).click();
}

/**
 * Conclui um item em andamento pela ficha: o botão "Marcar como lido" e, na pergunta, o que
 * confirma com o XP (decidido em 08/12/2026). Em andamento, a fileira de status não conclui.
 */
export async function concluirPelaFicha(page: Page, botao: string) {
  await page.getByRole("button", { name: botao, exact: true }).click();
  const pergunta = page.getByRole("region", { name: /^Marcar .* como .*\?$/ });
  await pergunta.getByRole("button", { name: /^Confirmar \+/ }).click();
}

/** Desmarca a conclusão pela página do item, confirmando na pergunta (QL-05), e espera gravar. */
export async function desmarcarAConclusao(page: Page) {
  await mudarStatusPara(page, "Desmarcar conclusão");
  const pergunta = page.getByRole("dialog", { name: "Desmarcar conclusão" });
  await esperarGravar(page, () => pergunta.getByRole("button", { name: "Desmarcar", exact: true }).click());
}
