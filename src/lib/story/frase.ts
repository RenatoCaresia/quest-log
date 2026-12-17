/** O mesmo limite do campo e da rota. A frase é descartada ao fechar a prévia. */
export const LIMITE_DA_FRASE = 80;

export function normalizarFrase(frase: string): string {
  return frase.replace(/[\u200B\uFEFF]/g, "").trim().replace(/\s+/g, " ");
}
