import type { Relogio } from "@/domain/backlog/texto-do-status";

type Dia = { data: string; numero: number; prazo: number | null };
type Mes = { titulo: string; dias: Dia[] };

/** Os meses que oferecem pelo menos um dia para terminar a quest. */
export function mesesDoPrazo(relogio: Relogio): Mes[] {
  return [];
}
