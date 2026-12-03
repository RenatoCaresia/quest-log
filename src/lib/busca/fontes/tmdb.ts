// Adaptador do TMDB (filmes e séries) para o formato único da busca.
import { notaDoPublico } from "../nota";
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

const CAPA = "https://image.tmdb.org/t/p/w342";

/** Converte a resposta de /search/movie para o formato único da busca. */
export function converterFilmesDoTmdb(resposta: { results: FilmeDoTmdb[] }): ResultadoDaBusca[] {
  return resposta.results.map((filme) => ({
    id: `tmdb-filme-${filme.id}`,
    midia: "filme",
    titulo: filme.title,
    tituloOriginal: filme.original_title ?? null,
    ano: Number(filme.release_date?.slice(0, 4)),
    autoria: null,
    capa: `${CAPA}${filme.poster_path}`,
    nota: notaDoPublico(filme.vote_average, filme.vote_count, 10),
  }));
}
