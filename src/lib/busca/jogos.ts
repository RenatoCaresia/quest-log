// Jogos pelo título original (QL-02, decisão de 03/12/2026): o IGDB guarda os nomes em
// inglês, então "duna" não acha nenhum jogo, mas "Dune" acha.

import { semAcento } from "./texto";

const comparavel = (texto: string) => semAcento(texto).trim();

/**
 * O título original do primeiro filme ou série encontrado, se ele for diferente do que a
 * pessoa digitou. É com ele que a busca de jogos roda de novo, num pedido a mais.
 */
export function tituloOriginalParaJogos(termo: string, titulosOriginais: readonly string[]): string | null {
  const primeiro = titulosOriginais[0];
  if (!primeiro || comparavel(primeiro) === comparavel(termo)) return null;
  return primeiro;
}
