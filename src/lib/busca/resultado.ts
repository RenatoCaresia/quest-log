// O formato único da busca (QL-02): cada fonte responde do seu jeito, e os adaptadores em
// fontes/ convertem tudo para isto (padrão Adapter).

export type Midia = "filme" | "serie" | "jogo" | "livro";

export type ResultadoDaBusca = {
  /** Único entre as fontes: "tmdb-filme-438631", "igdb-14593", "ol-OL893415W". */
  id: string;
  midia: Midia;
  titulo: string;
  /** O título na língua original, quando a fonte informa (só o TMDB informa). */
  tituloOriginal: string | null;
  ano: number | null;
  /** O autor do livro ou o estúdio do jogo. Filmes e séries ficam sem (decisão de 03/12/2026). */
  autoria: string | null;
  capa: string | null;
  /** De 0 a 5 estrelas, ou null com menos de 5 avaliações. */
  nota: number | null;
  /** Volume para o crédito e o link do resultado do Google Books. */
  volumeGoogle?: string;
};

/** Até quantos resultados cada fonte mostra (decisão de 03/12/2026). */
export const POR_FONTE = 10;

/** O que está em alta numa mídia, já no formato único, ou uma falha (QL-11). */
export type FonteDoEmAlta = () => Promise<ResultadoDaBusca[]>;

/** Quantos títulos cada fileira do "Em alta" mostra (QL-11, decidido em 09/12/2026). */
export const EM_ALTA_POR_MIDIA = 5;

