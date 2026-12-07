// Os números do progresso que vêm das fontes (QL-10): os episódios de cada temporada de uma
// série, do TMDB, e o número de páginas de um livro, da Open Library.
import type { EpisodiosPorTemporada } from "@/domain/progresso/serie";

/** Os detalhes de uma série no TMDB (/tv/{id}), só com o que o progresso usa. */
export type SerieDetalhadaDoTmdb = { seasons?: { season_number: number; episode_count: number }[] };

/** Os episódios de cada temporada, sem os especiais; null se não há números que valham. */
export function episodiosDoTmdb(_resposta: SerieDetalhadaDoTmdb): EpisodiosPorTemporada | null {
  return [];
}

/** A busca da Open Library por uma obra, só com o número de páginas. */
export type PaginasDaOpenLibrary = { docs: { number_of_pages_median?: number | null }[] };

/** O número de páginas da obra; null se a fonte não tem um número que valha. */
export function paginasDaOpenLibrary(_resposta: PaginasDaOpenLibrary): number | null {
  return 0;
}
