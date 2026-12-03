// O autor de um livro, como a Open Library informa (spike S0-08, aprendizado 3).

import { semAcento } from "./texto";

/** Os autores sem repetição, ignorando acentos e maiúsculas. Fica a primeira grafia. */
export function autoresSemRepeticao(autores: readonly string[] | undefined): string[] {
  const vistos = new Set<string>();
  return (autores ?? []).filter((autor) => {
    const chave = semAcento(autor);
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}
