// O que a tela escreve sobre o XP (QL-05, docs/features/ql-05-xp-e-niveis.feature).

/** O aviso depois de uma mudança no XP: o XP que entrou ou saiu e, se mudou, o nível. */
export type AvisoDeXp = { xp: string; nivel: string | null };

/** O aviso de ir de um XP total a outro; null quando o XP não mudou (trocar a nota). */
export function avisoDeXp(_antes: number, _depois: number): AvisoDeXp | null {
  return null;
}
