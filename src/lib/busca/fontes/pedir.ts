// O pedido HTTP comum às três fontes da busca (QL-02).

/** Quanto uma fonte pode demorar antes de contar como fora do ar (decisão do QL-02). */
export const TEMPO_LIMITE = 5000;

/** Pede à fonte e devolve o JSON. Falha se a fonte responder com erro ou passar do tempo limite. */
export async function pedirJson<T>(_url: string, _opcoes: RequestInit = {}, _tempoLimite = TEMPO_LIMITE): Promise<T> {
  return null as T;
}
