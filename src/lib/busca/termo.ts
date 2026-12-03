// Regras do que a pessoa digita na busca, em docs/features/ql-02-busca.feature.

/** A busca só acontece a partir de 2 letras, sem contar os espaços em volta. */
export function podeBuscar(_termo: string): boolean {
  return false;
}
