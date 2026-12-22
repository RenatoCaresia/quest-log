/** Uma parcela do extrato de XP: positiva ao ganhar, negativa no estorno, com o instante da ação. */
export type ParcelaDeXp = { xp: number; em: string };

/** Um nível a que a pessoa chegou, e quando. */
export type NivelAlcancado = { nivel: number; em: string };

/** Os níveis do histórico. */
export function niveisAlcancados(parcelas: readonly ParcelaDeXp[]): NivelAlcancado[] {
  void parcelas;
  return [];
}
