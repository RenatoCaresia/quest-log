// "Buscar só com o teclado", no painel de 2 colunas do computador (docs/features/ql-02-busca.feature).

/** Para onde vai o foco: o índice de um resultado, o campo de busca, ou nada (tecla sem efeito). */
export type DestinoDaTecla = number | "campo" | null;

/** O destino de uma tecla numa grade de `total` resultados, em `colunas` colunas. */
export function destinoNaGrade(tecla: string, atual: number, _total: number, colunas: number): DestinoDaTecla {
  if (tecla === "ArrowRight") return atual + 1;
  if (tecla === "ArrowDown") return atual + colunas;
  if (tecla === "ArrowUp") return atual - colunas < 0 ? "campo" : atual - colunas;
  return null;
}
