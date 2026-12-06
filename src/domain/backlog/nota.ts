// A nota de quem usa (QL-04, docs/features/ql-04-backlog.feature): de meia a 5 estrelas,
// de meia em meia, guardada de 1 a 10 (cada ponto é meia estrela). Só em item concluído.

/** Meia estrela e 5 estrelas, na escala guardada. */
export const NOTA_MINIMA = 1;
export const NOTA_MAXIMA = 10;

/** Se a nota pode ser gravada. */
export function notaValida(nota: number): boolean {
  return Number.isInteger(nota) && nota >= NOTA_MINIMA && nota <= NOTA_MAXIMA;
}

/** A nota em palavras, para o card e o leitor de tela: "4 estrelas e meia". */
export function textoDaNota(nota: number): string {
  if (nota === 1) return "meia estrela";
  const inteiras = Math.floor(nota / 2);
  const temMeia = nota % 2 === 1;
  const texto = `${inteiras} ${inteiras === 1 ? "estrela" : "estrelas"}`;
  return temMeia ? `${texto} e meia` : texto;
}

export type Estrela = "cheia" | "meia" | "vazia";

/** As cinco estrelas que desenham a nota. */
export function estrelasDaNota(nota: number): Estrela[] {
  // A estrela n (de 1 a 5) é cheia a partir da nota 2n, e meia na nota 2n − 1.
  return [1, 2, 3, 4, 5].map((n) => (nota >= 2 * n ? "cheia" : nota === 2 * n - 1 ? "meia" : "vazia"));
}
