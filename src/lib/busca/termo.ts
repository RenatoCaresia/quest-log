// Regras do que a pessoa digita na busca, em docs/features/ql-02-busca.feature.

/** A busca só acontece a partir de 2 letras, sem contar os espaços em volta. */
/** Quantas letras a busca precisa (decisão da QL-02). */
export const MINIMO_DE_LETRAS = 2;

export function podeBuscar(termo: string): boolean {
  return termo.trim().length >= MINIMO_DE_LETRAS;
}
