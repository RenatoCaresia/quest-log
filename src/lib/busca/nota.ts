// A nota do público na escala de 5 estrelas do app (QL-02, docs/features/ql-02-busca.feature).

/**
 * Converte a nota de uma fonte para 0 a 5 estrelas, com uma casa decimal.
 * `maximo` é o topo da escala da fonte: 10 no TMDB, 100 no IGDB e 5 na Open Library.
 */
export function notaEmEstrelas(nota: number | null | undefined, maximo: number): number | null {
  if (nota === null || nota === undefined) return null;
  return Math.round((nota / maximo) * 5 * 10) / 10;
}
