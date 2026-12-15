/** As quatro cores do eco, na ordem do logo. */
export const CORES_DO_ECO = ["var(--color-filme)", "var(--color-serie)", "var(--color-jogo)", "var(--color-livro)"];

/** O eco de um número grande, com as primeiras cores abertas, uma embaixo da outra. */
export function ecoDoNumero(cores: number, altura: number): string {
  if (cores === 0) return "none";
  return CORES_DO_ECO.slice(0, cores)
    .map((cor, i) => `0 ${(i + 1) * altura}px 0 ${cor}`)
    .join(", ");
}
