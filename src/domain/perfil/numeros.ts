// Os números do Perfil (QL-08, decididos em 14/12/2026): docs/features/ql-08-inicio-e-perfil.feature.

/**
 * A média das notas que a pessoa deu, em estrelas, com uma casa e a metade para cima (3,75 fica
 * 3,8). As notas vêm como o banco guarda, de 1 a 10 (cada ponto é meia estrela). null sem nenhuma.
 */
export function mediaDasNotas(notas: readonly number[]): number | null {
  if (notas.length === 0) return null;
  const soma = notas.reduce((total, nota) => total + nota, 0);
  // Em décimos de estrela: a soma em meias estrelas vezes 10, dividida por 2 por nota. A conta
  // começa em inteiros, para a metade exata (37,5) não virar 37,4999… e arredondar para baixo.
  return Math.round((soma * 10) / (2 * notas.length)) / 10;
}
