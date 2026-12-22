// Minha trajetória no Perfil (QL-13, fatia 5): docs/features/ql-13-perfil.feature. Cada obra concluída
// conta uma vez, no dia que a pessoa disse. O XP, as quests e as metas continuam no dia do registro.
import { diaDoStatus } from "@/domain/backlog/data-do-status";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";

/** Um item do backlog como a trajetória lê. A nota vai de 1 a 10: cada ponto é meia estrela. */
export type ItemDaTrajetoria = { midia: Midia; status: StatusDoItem; statusDesde: string; dataDoStatus: string | null; nota: number | null };

/** As obras concluídas, da mais recente para a mais antiga, cada uma com o dia em que terminou ("2024-03-03"). */
export function conclusoes<T extends ItemDaTrajetoria>(itens: readonly T[], fuso: string): (T & { dia: string })[] {
  return itens
    .filter((item) => item.status === "concluido")
    .map((item) => ({ ...item, dia: diaDoStatus(item, fuso) }))
    .sort((uma, outra) => outra.dia.localeCompare(uma.dia) || Date.parse(outra.statusDesde) - Date.parse(uma.statusDesde));
}
