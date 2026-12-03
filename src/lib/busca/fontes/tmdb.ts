// Adaptador do TMDB (filmes e séries) para o formato único da busca.
import type { ResultadoDaBusca } from "../resultado";

export type FilmeDoTmdb = {
  id: number;
  title: string;
  original_title?: string;
  release_date?: string;
  poster_path: string | null;
  vote_average?: number;
  vote_count?: number;
};

/** Converte a resposta de /search/movie para o formato único da busca. */
export function converterFilmesDoTmdb(_resposta: { results: FilmeDoTmdb[] }): ResultadoDaBusca[] {
  return [];
}
