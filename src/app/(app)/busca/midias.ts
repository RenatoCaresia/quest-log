import type { Midia } from "@/lib/busca/resultado";

type InfoDaMidia = { nome: string; cor: string };

/**
 * Nome e cor de cada mídia. A cor nunca aparece sozinha, sempre com o ícone (IconeDaMidia) e o
 * nome: filme e série têm claridade parecida (docs/identidade-visual.md, "Mídias").
 */
export const INFO_DAS_MIDIAS: Record<Midia, InfoDaMidia> = {
  filme: { nome: "Filme", cor: "var(--color-filme)" },
  serie: { nome: "Série", cor: "var(--color-serie)" },
  jogo: { nome: "Jogo", cor: "var(--color-jogo)" },
  livro: { nome: "Livro", cor: "var(--color-livro)" },
};

/** As mídias na ordem dos filtros. */
export const MIDIAS: readonly Midia[] = ["filme", "serie", "jogo", "livro"];
