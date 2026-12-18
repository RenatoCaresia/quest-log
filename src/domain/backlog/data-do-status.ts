// A data do status é da pessoa (QL-04, docs/features/ql-04-backlog.feature): a ficha, o card e o
// filtro "Concluídos em" mostram o dia que ela disse. O XP, as quests, as metas, as conquistas e a
// ordem do Início continuam no dia do registro, e por isso não passam por aqui.
import { diaNoFuso } from "@/domain/datas";

/** O dia que o item mostra, como "2024-03-03": o que a pessoa disse ou, sem ele, o do registro. */
export function diaDoStatus(item: { statusDesde: string; dataDoStatus: string | null }, fuso: string): string {
  return item.dataDoStatus ?? diaNoFuso(new Date(item.statusDesde), fuso);
}

/** A primeira data que vale. */
export const PRIMEIRO_DIA = "1900-01-01";

export function dataVale(data: string, hoje: string): boolean {
  return false;
}
