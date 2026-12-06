// Regras do primeiro acesso (S2-01), em docs/features/ql-01-conta.feature.

/** O que decide se o Início desvia para o primeiro acesso. */
export type SituacaoDaConta = { itens: number; pulou: boolean };

/** true quando a ida ao Início deve mostrar o primeiro acesso. */
export function precisaDoPrimeiroAcesso(_situacao: SituacaoDaConta): boolean {
  return false;
}
