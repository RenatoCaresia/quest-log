// Jogos pelo título original (QL-02, decisão de 03/12/2026): o IGDB guarda os nomes em
// inglês, então "duna" não acha nenhum jogo, mas "Dune" acha.

/**
 * O título original do primeiro filme ou série encontrado, se ele for diferente do que a
 * pessoa digitou. É com ele que a busca de jogos roda de novo, num pedido a mais.
 */
export function tituloOriginalParaJogos(_termo: string, titulosOriginais: readonly string[]): string | null {
  return titulosOriginais[0] ?? null;
}
