// O card de story (QL-09): docs/features/ql-09-compartilhar.feature.
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";

/**
 * A conquista que entra no card, entre as que a conclusão desbloqueou: com duas ou mais, a
 * última na ordem das regras do jogo (decidido em 14/12/2026). Sem nenhuma, null.
 */
export function conquistaDoCard(desbloqueadas: readonly Conquista[]): Conquista | null {
  return CONQUISTAS.findLast((conquista) => desbloqueadas.includes(conquista)) ?? null;
}
