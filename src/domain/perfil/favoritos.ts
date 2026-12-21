import type { StatusDoItem } from "../backlog/status";

/** Quantas obras cabem na prateleira do Perfil (QL-13). */
export const LUGARES_DOS_FAVORITOS = 6;

/** O que uma obra do backlog precisa ter para entrar nos seis. */
export type ObraParaFavorito = { status: StatusDoItem; coracao: boolean };

/** As obras com o coração, em qualquer status, e as concluídas. */
export function podeSerFavorita(obra: ObraParaFavorito): boolean {
  return obra.coracao || obra.status === "concluido";
}
