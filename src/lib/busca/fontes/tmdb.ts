// Adaptador do TMDB (filmes e séries) para o formato único da busca.
import { notaDoPublico } from "../nota";
import { POR_FONTE, type ResultadoDaBusca } from "../resultado";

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

/** O ano de uma data "2021-09-15". O TMDB manda "" quando não sabe a data. */
function anoDaData(data: string | undefined): number | null {
  const ano = Number.parseInt(data?.slice(0, 4) ?? "", 10);
  return Number.isNaN(ano) ? null : ano;
}

/** Converte a resposta de /search/movie para o formato único da busca. */
export function converterFilmesDoTmdb(resposta: { results: FilmeDoTmdb[] }): ResultadoDaBusca[] {
  return resposta.results.slice(0, POR_FONTE).map((filme) => ({
    id: `tmdb-filme-${filme.id}`,
    midia: "filme",
    titulo: filme.title,
    tituloOriginal: filme.original_title ?? null,
    ano: anoDaData(filme.release_date),
    autoria: null,
    capa: filme.poster_path ? `${CAPA}${filme.poster_path}` : null,
    nota: notaDoPublico(filme.vote_average, filme.vote_count, 10),
  }));
}

export type SerieDoTmdb = {
  id: number;
  name: string;
  original_name?: string;
  first_air_date?: string;
  poster_path: string | null;
  vote_average?: number;
  vote_count?: number;
};

/** Converte a resposta de /search/tv para o formato único da busca. */
export function converterSeriesDoTmdb(resposta: { results: SerieDoTmdb[] }): ResultadoDaBusca[] {
  return resposta.results.slice(0, POR_FONTE).map((serie) => ({
    id: `tmdb-serie-${serie.id}`,
    midia: "serie",
    titulo: serie.name,
    tituloOriginal: serie.original_name ?? null,
    ano: anoDaData(serie.first_air_date),
    autoria: null,
    capa: serie.poster_path ? `${CAPA}${serie.poster_path}` : null,
    nota: notaDoPublico(serie.vote_average, serie.vote_count, 10),
  }));
}

