// "Buscar só com o teclado", no painel de 2 colunas do computador (docs/features/ql-02-busca.feature).

/** Para onde vai o foco: o índice de um resultado, o campo de busca, ou nada (tecla sem efeito). */
export type DestinoDaTecla = number | "campo" | null;

/** O destino de uma tecla numa grade de `total` resultados, em `colunas` colunas. */
export function destinoNaGrade(tecla: string, atual: number, total: number, colunas: number): DestinoDaTecla {
  const ultimo = total - 1;
  if (tecla === "ArrowRight") return Math.min(ultimo, atual + 1);
  if (tecla === "ArrowLeft") return Math.max(0, atual - 1);
  if (tecla === "ArrowDown") {
    // Sem linha de baixo, fica onde está; com uma linha de baixo mais curta, vai para o último.
    const naUltimaLinha = Math.floor(atual / colunas) === Math.floor(ultimo / colunas);
    return naUltimaLinha ? atual : Math.min(ultimo, atual + colunas);
  }
  if (tecla === "ArrowUp") return atual - colunas < 0 ? "campo" : atual - colunas;
  if (tecla === "Home") return 0;
  if (tecla === "End") return ultimo;
  return null;
}
