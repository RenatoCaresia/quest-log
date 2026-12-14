// O card de story (QL-09): docs/features/ql-09-compartilhar.feature.
/** As cinco estrelas do card: as acesas, a meia (se houver) e as apagadas. */
export type EstrelasDoCard = { cheias: number; meia: boolean; apagadas: number };

/**
 * As estrelas da nota no card, que é guardada em meias estrelas, de 1 a 10: 9 são 4 estrelas e
 * meia. Sem nota, null, e o card fica sem estrelas.
 */
export function estrelasDoCard(nota: number | null): EstrelasDoCard | null {
  if (nota === null) return null;
  const cheias = Math.floor(nota / 2);
  const meia = nota % 2 === 1;
  return { cheias, meia, apagadas: 5 - cheias - (meia ? 1 : 0) };
}
