/** Quantas conquistas ficam à vista no Perfil (QL-13). */
export const LUGARES_DAS_FIXADAS = 3;

/** Dá para tocar nela: já está marcada, para desmarcar, ou ainda há lugar. */
export function podeAlternar(fixadas: string[], id: string): boolean {
  return fixadas.includes(id) || fixadas.length < LUGARES_DAS_FIXADAS;
}

/** Marca ou desmarca uma conquista. As outras ficam na ordem em que foram marcadas, e uma quarta não entra. */
export function alternar(fixadas: string[], id: string): string[] {
  if (fixadas.includes(id)) return fixadas.filter((cada) => cada !== id);
  return podeAlternar(fixadas, id) ? [...fixadas, id] : fixadas;
}
