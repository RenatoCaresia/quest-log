// Adaptador da Open Library (livros) para o formato único da busca.
import { autoresSemRepeticao } from "../autores";
import type { FonteDaBusca } from "../buscar";
import { notaDoPublico } from "../nota";
import { POR_FONTE, type ResultadoDaBusca } from "../resultado";
import { pedirJson, TEMPO_LIMITE } from "./pedir";

export type LivroDaOpenLibrary = {
  key: string;
  title: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number | null;
  ratings_average?: number | null;
  ratings_count?: number | null;
};

const API = "https://openlibrary.org/search.json";
const CAPA = "https://covers.openlibrary.org/b/id";

/** Converte a resposta de search.json para o formato único da busca. */
export function converterLivrosDaOpenLibrary(resposta: { docs: LivroDaOpenLibrary[] }): ResultadoDaBusca[] {
  return resposta.docs.slice(0, POR_FONTE).map((livro) => ({
    // A chave vem como "/works/OL893414W"; o id fica só com a parte final.
    id: `ol-${livro.key.split("/").pop()}`,
    midia: "livro",
    titulo: livro.title,
    tituloOriginal: null,
    ano: livro.first_publish_year ?? null,
    // O primeiro autor, sem as repetições com e sem acento (spike S0-08).
    autoria: autoresSemRepeticao(livro.author_name)[0] ?? null,
    capa: livro.cover_i ? `${CAPA}/${livro.cover_i}-M.jpg` : null,
    nota: notaDoPublico(livro.ratings_average, livro.ratings_count, 5),
  }));
}

/** A busca de livros da Open Library, pronta para o orquestrador. */
export function fonteDeLivrosDaOpenLibrary(_email: string, _tempoLimite = TEMPO_LIMITE): FonteDaBusca {
  return async () => converterLivrosDaOpenLibrary(await pedirJson(API));
}
