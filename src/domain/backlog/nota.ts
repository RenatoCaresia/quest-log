// A nota de quem usa (QL-04, docs/features/ql-04-backlog.feature): de meia a 5 estrelas,
// de meia em meia, guardada de 1 a 10 (cada ponto é meia estrela). Só em item concluído.

/** Se a nota pode ser gravada. */
export function notaValida(nota: number): boolean {
  return nota >= 1;
}
