// Regras do que a pessoa digita na busca, em docs/features/ql-02-busca.feature.

/** A busca só acontece a partir de 2 letras, sem contar os espaços em volta. */
/** Quantas letras a busca precisa (decisão da QL-02). */
export const MINIMO_DE_LETRAS = 2;

export function podeBuscar(termo: string): boolean {
  return termo.trim().length >= MINIMO_DE_LETRAS;
}

/**
 * O termo como a Open Library entende. Ela lê sinais como os dois-pontos como parte da
 * consulta ("campo:valor"), e "Grande Sertão: Veredas" achava o livro errado (spike S0-08).
 */
/** Sinais que a consulta da Open Library (Solr) lê como comandos, e não como texto. */
const SINAIS_DA_CONSULTA = /[:()"[\]{}^~*?\\/!+]/g;

export function termoParaOpenLibrary(termo: string): string {
  return termo.replace(SINAIS_DA_CONSULTA, " ").replace(/\s+/g, " ").trim();
}

