// A nota do público na escala de 5 estrelas do app (QL-02, docs/features/ql-02-busca.feature).

/**
 * Converte a nota de uma fonte para 0 a 5 estrelas, com uma casa decimal.
 * `maximo` é o topo da escala da fonte: 10 no TMDB, 100 no IGDB e 5 na Open Library.
 */
export function notaEmEstrelas(nota: number | null | undefined, maximo: number): number | null {
  if (nota === null || nota === undefined) return null;
  return Math.round((nota / maximo) * 5 * 10) / 10;
}

/** Quantas avaliações a nota precisa para aparecer (decisão de 03/12/2026). */
export const MINIMO_DE_AVALIACOES = 5;

/**
 * A nota que a busca mostra: só a partir de 5 avaliações (decisão de 03/12/2026), porque
 * uma nota 10 dada por uma pessoa só viraria 5 estrelas. Abaixo disso, "sem nota".
 */
export function notaDoPublico(
  nota: number | null | undefined,
  avaliacoes: number | null | undefined,
  maximo: number,
): number | null {
  if ((avaliacoes ?? 0) < MINIMO_DE_AVALIACOES) return null;
  return notaEmEstrelas(nota, maximo);
}

