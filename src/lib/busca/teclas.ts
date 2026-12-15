// "Buscar só com o teclado", na página da Busca do computador (docs/features/ql-02-busca.feature).

/** Para onde vai o foco: o índice de um resultado, o campo de busca, ou nada (tecla sem efeito). */
export type DestinoDaTecla = number | "campo" | null;

/** O destino de uma tecla numa lista de `total` resultados, um embaixo do outro. */
export function destinoNaLista(tecla: string, atual: number, total: number): DestinoDaTecla {
  const ultimo = total - 1;
  if (tecla === "ArrowDown") return Math.min(ultimo, atual + 1);
  if (tecla === "ArrowUp") return atual === 0 ? "campo" : atual - 1;
  if (tecla === "Home") return 0;
  if (tecla === "End") return ultimo;
  if (tecla === "Escape") return "campo";
  return null;
}
