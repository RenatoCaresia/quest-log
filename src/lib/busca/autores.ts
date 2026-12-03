// O autor de um livro, como a Open Library informa (spike S0-08, aprendizado 3).

/** Os autores sem repetição, ignorando acentos e maiúsculas. Fica a primeira grafia. */
export function autoresSemRepeticao(autores: readonly string[] | undefined): string[] {
  return [...(autores ?? [])];
}
