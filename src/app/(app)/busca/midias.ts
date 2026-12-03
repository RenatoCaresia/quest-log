import type { Midia } from "@/lib/busca/resultado";
import type { NomeDoIcone } from "@/lib/icones";

type InfoDaMidia = { nome: string; cor: string; icone: NomeDoIcone };

/**
 * Nome, cor e ícone de cada mídia. A cor nunca aparece sozinha, sempre com o ícone e o
 * nome: filme e série têm claridade parecida (docs/identidade-visual.md, "Mídias").
 */
export const INFO_DAS_MIDIAS: Record<Midia, InfoDaMidia> = {
  filme: { nome: "Filme", cor: "var(--color-filme)", icone: "claquete" },
  serie: { nome: "Série", cor: "var(--color-serie)", icone: "tv" },
  jogo: { nome: "Jogo", cor: "var(--color-jogo)", icone: "controle" },
  livro: { nome: "Livro", cor: "var(--color-livro)", icone: "livro" },
};

/** As mídias na ordem dos filtros. */
export const MIDIAS: readonly Midia[] = ["filme", "serie", "jogo", "livro"];
