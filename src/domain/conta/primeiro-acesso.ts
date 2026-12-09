// Regras do primeiro acesso (S2-01), em docs/features/ql-01-conta.feature.

/** O que decide se o Início desvia para o primeiro acesso. */
export type SituacaoDaConta = {
  itens: number;
  /** Quantos itens estão concluídos agora: um basta para não pedir mais (decisão de 09/12/2026). */
  concluidos: number;
  pulou: boolean;
};

/** Quantos itens o primeiro acesso pede antes do Início (decisão de 05/12/2026). */
export const ITENS_DO_PRIMEIRO_ACESSO = 3;

/** true quando a ida ao Início deve mostrar o primeiro acesso. */
export function precisaDoPrimeiroAcesso(situacao: SituacaoDaConta): boolean {
  return !situacao.pulou && situacao.concluidos === 0 && faltamNoPrimeiroAcesso(situacao.itens) > 0;
}

/** Quantos itens ainda faltam para completar o primeiro acesso. */
export function faltamNoPrimeiroAcesso(itens: number): number {
  return Math.max(0, ITENS_DO_PRIMEIRO_ACESSO - itens);
}
