// Adaptador da Open Library (livros) para o formato único da busca.
import { autoresSemRepeticao } from "../autores";
import { notaDoPublico } from "../nota";
import { POR_FONTE, type ResultadoDaBusca } from "../resultado";

export type LivroDaOpenLibrary = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number | null;
  ratings_average?: number | null;
  ratings_count?: number | null;
};

/** Converte a resposta de search.json para o formato único da busca. */
export function converterLivrosDaOpenLibrary(_resposta: { docs: LivroDaOpenLibrary[] }): ResultadoDaBusca[] {
  return [];
}
