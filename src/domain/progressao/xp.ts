// O XP de cada ação (docs/regras-do-jogo.md, "XP"; docs/features/ql-05-xp-e-niveis.feature).
import type { Midia } from "@/lib/busca/resultado";

const XP_DE_CONCLUIR: Record<Midia, number> = { filme: 500, serie: 1500, livro: 1500, jogo: 2000 };

export function xpDeConcluir(midia: Midia): number {
  return XP_DE_CONCLUIR[midia];
}
