// A ordem dos resultados das três fontes (QL-02, decisão de 03/12/2026).

/**
 * Junta as listas intercalando: o primeiro de cada uma, depois os segundos, e assim por
 * diante. Assim nenhuma mídia fica escondida no fim, e cada fonte mantém a própria ordem
 * de relevância.
 */
export function intercalar<T>(listas: readonly (readonly T[])[]): T[] {
  const juntos: T[] = [];
  const maior = Math.max(0, ...listas.map((lista) => lista.length));
  for (let posicao = 0; posicao < maior; posicao++) {
    for (const lista of listas) {
      if (posicao < lista.length) juntos.push(lista[posicao]);
    }
  }
  return juntos;
}
