// O que o Início escreve (QL-08, docs/features/ql-08-inicio-e-perfil.feature).
import { nomeDoStatus, type StatusDoItem } from "@/domain/backlog/status";
import { barraDoProgresso, type ProgressoDoItem } from "@/domain/progresso/progresso";
import { maisUmEpisodio } from "@/domain/progresso/serie";
import type { Midia } from "@/lib/busca/resultado";
import { textoDoEpisodio, textoDoProgresso } from "@/lib/progresso/tela";

/** A âncora que a volta da ficha leva ao Início ("/inicio#card-<id>"), para o foco voltar ao card. */
export const ANCORA_DO_CARD = "card-";

/** Quantos títulos em andamento o Início mostra (decidido em 08/12/2026). */
export const EM_ANDAMENTO_NO_INICIO = 4;

/** Uma linha do card: "Último visto" é o rótulo e "T1 E3" o texto. Sem rótulo, só o texto. */
export type LinhaDoCard = { rotulo: string | null; texto: string };

/** Onde a pessoa parou, em destaque no card, e a barra; null em filme e jogo, que não têm progresso. */
export type RetomadaNoCard = { linhas: LinhaDoCard[]; barra: number | null };

/**
 * O ponto de retomada, no card do Backlog (#115): "Último visto · T1 E3" e "Próximo · T1 E4" na série,
 * "Página 120 de 605" no livro. A barra só aparece depois do primeiro registro, e só quando o
 * total é conhecido.
 */
export function retomadaNoCard(progresso: ProgressoDoItem | null): RetomadaNoCard | null {
  if (progresso === null) return null;
  if (progresso.midia === "livro") {
    const barra = progresso.pagina === null ? null : barraDoProgresso(progresso);
    return { linhas: [{ rotulo: null, texto: textoDoProgresso(progresso) }], barra };
  }

  const { onde, episodios } = progresso;
  const linhas: LinhaDoCard[] = [
    onde === null ? { rotulo: null, texto: "Nenhum episódio marcado" } : { rotulo: "Último visto", texto: textoDoEpisodio(onde) },
  ];
  // Sem os episódios do TMDB, o próximo só é conhecido antes do primeiro: o T1 E1.
  if (episodios.length > 0 || onde === null) {
    const proximo = maisUmEpisodio(onde, episodios);
    linhas.push(proximo ? { rotulo: "Próximo", texto: textoDoEpisodio(proximo) } : { rotulo: null, texto: "Você viu o último episódio" });
  }
  return { linhas, barra: onde === null ? null : barraDoProgresso(progresso) };
}

/**
 * O que o card do Início mostra (o Início em lista, decidido em 14/12/2026): a linha em destaque,
 * a de baixo, em letra menor, e a barra. Na série, o próximo episódio vem em destaque e o último
 * visto embaixo; no livro, a página; no filme e no jogo, que não têm progresso, o status
 * ("Assistindo", "Jogando"). A barra só aparece depois do primeiro registro, e só quando o total
 * é conhecido.
 */
export type CardDoInicio = { destaque: LinhaDoCard; abaixo: LinhaDoCard | null; barra: number | null };

export function cardDoInicio({ midia, status, progresso }: { midia: Midia; status: StatusDoItem; progresso: ProgressoDoItem | null }): CardDoInicio {
  if (progresso === null) return { destaque: { rotulo: null, texto: nomeDoStatus(status, midia) }, abaixo: null, barra: null };
  if (progresso.midia === "livro") {
    const barra = progresso.pagina === null ? null : barraDoProgresso(progresso);
    return { destaque: { rotulo: null, texto: textoDoProgresso(progresso) }, abaixo: null, barra };
  }

  const { onde, episodios } = progresso;
  if (onde === null) {
    return { destaque: { rotulo: "Próximo", texto: textoDoEpisodio(maisUmEpisodio(null, episodios)!) }, abaixo: { rotulo: null, texto: "Nenhum episódio marcado" }, barra: null };
  }
  const ultimoVisto: LinhaDoCard = { rotulo: "Último visto", texto: textoDoEpisodio(onde) };
  // Sem os episódios do TMDB, o próximo não é conhecido: só o último visto, sem a barra.
  if (episodios.length === 0) return { destaque: ultimoVisto, abaixo: null, barra: null };
  const proximo = maisUmEpisodio(onde, episodios);
  const destaque: LinhaDoCard = proximo ? { rotulo: "Próximo", texto: textoDoEpisodio(proximo) } : { rotulo: null, texto: "Você viu o último episódio" };
  return { destaque, abaixo: ultimoVisto, barra: barraDoProgresso(progresso) };
}

/** A linha como se vê: "Último visto · T1 E3". */
export function linhaQueSeVe({ rotulo, texto }: LinhaDoCard): string {
  return rotulo ? `${rotulo} · ${texto}` : texto;
}

/** A linha como o leitor de tela lê: "Último visto: T1 E3". */
export function linhaQueSeOuve({ rotulo, texto }: LinhaDoCard): string {
  return rotulo ? `${rotulo}: ${texto}` : texto;
}

/** O nome do card para o leitor de tela: o título, a mídia e o que se vê, na mesma ordem. */
export function rotuloDoCardDoInicio(titulo: string, nomeDaMidia: string, { destaque, abaixo }: CardDoInicio): string {
  return [titulo, nomeDaMidia, linhaQueSeOuve(destaque), ...(abaixo ? [linhaQueSeOuve(abaixo)] : [])].join(", ");
}

/**
 * Onde as quests e o resumo ficam no computador, como no modelo do Início em lista (14/12/2026).
 * Com pouco em andamento, ou sem quest, as quests descem para a coluna principal, embaixo do que
 * está em andamento, e o resumo fica na lateral, embaixo do nível. Com mais coisa, as quests vão
 * para a lateral, e o resumo entra no cartão do nível quando a lateral ficaria comprida demais.
 * No celular, a ordem é sempre a mesma: em andamento, quests, nível e resumo.
 */
export type ArranjoDoInicio = { quests: "principal" | "lateral"; resumoNoNivel: boolean };

export function arranjoDoInicio(cards: number, quests: number): ArranjoDoInicio {
  const curto = cards < 2 || quests === 0 || (cards === 2 && quests === 2);
  if (curto) return { quests: "principal", resumoNoNivel: false };
  return { quests: "lateral", resumoNoNivel: cards === 2 || cards === 3 || quests === 2 };
}
