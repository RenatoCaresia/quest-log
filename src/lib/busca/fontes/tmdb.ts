// Adaptador do TMDB (filmes e séries) para o formato único da busca.
import type { FonteDaBusca } from "../buscar";
import { notaDoPublico } from "../nota";
import { temAVer } from "../relevancia";
import { EM_ALTA_POR_MIDIA, POR_FONTE, type FonteDoEmAlta, type ResultadoDaBusca } from "../resultado";
import { pedirJson, TEMPO_LIMITE } from "./pedir";

export type FilmeDoTmdb = {
  id: number;
  title: string;
  original_title?: string;
  release_date?: string;
  poster_path: string | null;
  vote_average?: number;
  vote_count?: number;
  /** O TMDB marca assim o que não é filme de verdade: shows, compilações, stand-up. */
  video?: boolean;
  /** Conteúdo adulto: a busca já pede sem ele; as tendências trazem o campo. */
  adult?: boolean;
};

const API = "https://api.themoviedb.org/3";
const CAPA = "https://image.tmdb.org/t/p/w342";

/** O ano de uma data "2021-09-15". O TMDB manda "" quando não sabe a data. */
function anoDaData(data: string | undefined): number | null {
  const ano = Number.parseInt(data?.slice(0, 4) ?? "", 10);
  return Number.isNaN(ano) ? null : ano;
}

/** O que filmes e séries têm em comum, com os nomes de campo do TMDB já traduzidos. */
type ObraDoTmdb = {
  id: number;
  titulo: string;
  tituloOriginal?: string;
  data?: string;
  poster: string | null;
  nota?: number;
  avaliacoes?: number;
};

/** Sem capa e sem nenhuma avaliação é um cadastro solto (um trailer, por exemplo), e não uma obra. */
function eCadastroSolto(obra: ObraDoTmdb): boolean {
  return !obra.poster && !obra.avaliacoes;
}

function paraResultado(obra: ObraDoTmdb, midia: "filme" | "serie"): ResultadoDaBusca {
  return {
    id: `tmdb-${midia}-${obra.id}`,
    midia,
    titulo: obra.titulo,
    tituloOriginal: obra.tituloOriginal ?? null,
    ano: anoDaData(obra.data),
    autoria: null,
    capa: obra.poster ? `${CAPA}${obra.poster}` : null,
    nota: notaDoPublico(obra.nota, obra.avaliacoes, 10),
  };
}

function converterObras(obras: ObraDoTmdb[], midia: "filme" | "serie", termo: string): ResultadoDaBusca[] {
  const aparecem = obras.filter(
    (obra) => !eCadastroSolto(obra) && temAVer(termo, [obra.titulo, obra.tituloOriginal]),
  );
  return aparecem.slice(0, POR_FONTE).map((obra) => paraResultado(obra, midia));
}

/** O "Em alta" (QL-11): sem a regra das palavras buscadas, os primeiros da semana. */
function converterObrasEmAlta(obras: ObraDoTmdb[], midia: "filme" | "serie"): ResultadoDaBusca[] {
  return obras
    .filter((obra) => !eCadastroSolto(obra))
    .slice(0, EM_ALTA_POR_MIDIA)
    .map((obra) => paraResultado(obra, midia));
}

function obraDoFilme(filme: FilmeDoTmdb): ObraDoTmdb {
  return {
    id: filme.id,
    titulo: filme.title,
    tituloOriginal: filme.original_title,
    data: filme.release_date,
    poster: filme.poster_path,
    nota: filme.vote_average,
    avaliacoes: filme.vote_count,
  };
}

/** Converte a resposta de /search/movie para o formato único da busca, só com o que tem a ver com o termo. */
export function converterFilmesDoTmdb(resposta: { results: FilmeDoTmdb[] }, termo: string): ResultadoDaBusca[] {
  const obras = resposta.results.filter((filme) => !filme.video).map(obraDoFilme);
  return converterObras(obras, "filme", termo);
}

/** Converte os filmes em alta da semana (/trending/movie/week) para o formato único (QL-11). */
export function converterFilmesEmAltaDoTmdb(resposta: { results: FilmeDoTmdb[] }): ResultadoDaBusca[] {
  const obras = resposta.results.filter((filme) => !filme.video && !filme.adult).map(obraDoFilme);
  return converterObrasEmAlta(obras, "filme");
}

export type SerieDoTmdb = {
  id: number;
  name: string;
  original_name?: string;
  first_air_date?: string;
  poster_path: string | null;
  vote_average?: number;
  vote_count?: number;
  adult?: boolean;
};

function obraDaSerie(serie: SerieDoTmdb): ObraDoTmdb {
  return {
    id: serie.id,
    titulo: serie.name,
    tituloOriginal: serie.original_name,
    data: serie.first_air_date,
    poster: serie.poster_path,
    nota: serie.vote_average,
    avaliacoes: serie.vote_count,
  };
}

/** Converte a resposta de /search/tv para o formato único da busca, só com o que tem a ver com o termo. */
export function converterSeriesDoTmdb(resposta: { results: SerieDoTmdb[] }, termo: string): ResultadoDaBusca[] {
  return converterObras(resposta.results.map(obraDaSerie), "serie", termo);
}

/** Converte as séries em alta da semana (/trending/tv/week) para o formato único (QL-11). */
export function converterSeriesEmAltaDoTmdb(resposta: { results: SerieDoTmdb[] }): ResultadoDaBusca[] {
  return converterObrasEmAlta(resposta.results.filter((serie) => !serie.adult).map(obraDaSerie), "serie");
}

/** Pede uma busca ao TMDB, em português e sem conteúdo adulto. */
function buscarNoTmdb<T>(tipo: "movie" | "tv", termo: string, token: string, tempoLimite: number) {
  const parametros = new URLSearchParams({ query: termo, language: "pt-BR", include_adult: "false", page: "1" });
  return pedirJson<{ results: T[] }>(
    `${API}/search/${tipo}?${parametros}`,
    { headers: { Authorization: `Bearer ${token}`, accept: "application/json" } },
    tempoLimite,
  );
}

/** A busca de filmes do TMDB, pronta para o orquestrador. O token fica só no servidor. */
export function fonteDeFilmesDoTmdb(token: string, tempoLimite = TEMPO_LIMITE): FonteDaBusca {
  return async (termo) => converterFilmesDoTmdb(await buscarNoTmdb<FilmeDoTmdb>("movie", termo, token, tempoLimite), termo);
}

/** A busca de séries do TMDB, pronta para o orquestrador. */
export function fonteDeSeriesDoTmdb(token: string, tempoLimite = TEMPO_LIMITE): FonteDaBusca {
  return async (termo) => converterSeriesDoTmdb(await buscarNoTmdb<SerieDoTmdb>("tv", termo, token, tempoLimite), termo);
}

/** Os filmes em alta da semana no TMDB, em português (QL-11). */
export function emAltaDeFilmesDoTmdb(token: string, tempoLimite = TEMPO_LIMITE, endereco = API): FonteDoEmAlta {
  return async () =>
    converterFilmesEmAltaDoTmdb(await tendenciasDoTmdb<FilmeDoTmdb>(`${endereco}/trending/movie/week`, token, tempoLimite));
}

/** As séries em alta da semana no TMDB, em português (QL-11). */
export function emAltaDeSeriesDoTmdb(token: string, tempoLimite = TEMPO_LIMITE, endereco = API): FonteDoEmAlta {
  return async () =>
    converterSeriesEmAltaDoTmdb(await tendenciasDoTmdb<SerieDoTmdb>(`${endereco}/trending/tv/week`, token, tempoLimite));
}

function tendenciasDoTmdb<T>(endereco: string, token: string, tempoLimite: number) {
  return pedirJson<{ results: T[] }>(
    `${endereco}?language=pt-BR`,
    { headers: { Authorization: `Bearer ${token}`, accept: "application/json" } },
    tempoLimite,
  );
}
