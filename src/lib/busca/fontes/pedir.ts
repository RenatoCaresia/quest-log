// O pedido HTTP comum às três fontes da busca (QL-02).

/** Quanto uma fonte pode demorar antes de contar como fora do ar (decisão do QL-02). */
export const TEMPO_LIMITE = 5000;

/** Pede à fonte e devolve o JSON. Falha se a fonte responder com erro ou passar do tempo limite. */
export async function pedirJson<T>(url: string, opcoes: RequestInit = {}, _tempoLimite = TEMPO_LIMITE): Promise<T> {
  const resposta = await fetch(url, opcoes);
  if (!resposta.ok) throw new Error(`${new URL(url).host} respondeu HTTP ${resposta.status}`);
  return (await resposta.json()) as T;
}
