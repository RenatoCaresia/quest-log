// O XP de cada ação (docs/regras-do-jogo.md, "XP"; docs/features/ql-05-xp-e-niveis.feature).
import type { Midia } from "@/lib/busca/resultado";

export function xpDeConcluir(midia: Midia): number {
  return 500;
}
