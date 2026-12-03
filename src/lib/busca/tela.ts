// O que a tela da busca escreve sobre os resultados (QL-02, docs/features/ql-02-busca.feature).
import type { Midia, ResultadoDaBusca } from "./resultado";

/** A nota no selo redondo da capa: "4,3", ou "sem nota" com menos de 5 avaliações. */
export function notaNaCapa(_nota: number | null): string {
  return "";
}
