// Os números do progresso que vêm das fontes (QL-10): os episódios de cada temporada de uma
// série, do TMDB, e o número de páginas de um livro, da Open Library.
import { totalValido } from "@/domain/progresso/livro";
import { episodiosValidos, type EpisodiosPorTemporada } from "@/domain/progresso/serie";

/** Os detalhes de uma série no TMDB (/tv/{id}), só com o que o progresso usa. */
export type SerieDetalhadaDoTmdb = { seasons?: { season_number: number; episode_count: number }[] };

/** Os episódios de cada temporada, sem os especiais; null se não há números que valham. */
export function episodiosDoTmdb(resposta: SerieDetalhadaDoTmdb): EpisodiosPorTemporada | null {
  // A temporada 0 são os especiais, e uma temporada anunciada ainda não tem episódios.
  const episodios = (resposta.seasons ?? [])
    .filter((temporada) => temporada.season_number > 0 && temporada.episode_count > 0)
    .sort((uma, outra) => uma.season_number - outra.season_number)
    .map((temporada) => temporada.episode_count);
  return episodiosValidos(episodios) ? episodios : null;
}

/** A busca da Open Library por uma obra, só com o número de páginas. */
export type PaginasDaOpenLibrary = { docs: { key?: string; number_of_pages_median?: number | null }[] };

/** O número de páginas da obra; null se a fonte não tem um número que valha. */
export function paginasDaOpenLibrary(resposta: PaginasDaOpenLibrary): number | null {
  const paginas = resposta.docs[0]?.number_of_pages_median;
  return typeof paginas === "number" && totalValido(paginas, null) ? paginas : null;
}
