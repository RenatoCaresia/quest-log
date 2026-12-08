// A nota na ficha (docs/features/ql-04-concluir-e-avaliar.feature): o número ao lado das
// estrelas e a nota no ponto do dedo, para tocar ou deslizar pela faixa das estrelas.
import { NOTA_MAXIMA, NOTA_MINIMA } from "@/domain/backlog/nota";

/** O número da nota em estrelas, ao lado delas: 9 vira "4,5", e 8 vira "4". */
export function numeroDaNota(nota: number): string {
  return (nota / 2).toLocaleString("pt-BR", { maximumFractionDigits: 1 });
}

/**
 * A nota no ponto do dedo, de 1 a 10: a faixa das cinco estrelas tem dez metades, e cada
 * metade é uma meia estrela. Fora da faixa, vale a ponta mais perto.
 */
export function notaNaPosicao(x: number, largura: number): number {
  const metade = largura / NOTA_MAXIMA;
  return Math.min(NOTA_MAXIMA, Math.max(NOTA_MINIMA, Math.ceil(x / metade)));
}
