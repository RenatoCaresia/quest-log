// O que a tela da busca escreve sobre os resultados (QL-02, docs/features/ql-02-busca.feature).
import type { Midia, ResultadoDaBusca } from "./resultado";

/** A nota no selo redondo da capa: "4,3", ou "sem nota" com menos de 5 avaliações. */
export function notaNaCapa(nota: number | null): string {
  if (nota === null) return "sem nota";
  return nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
