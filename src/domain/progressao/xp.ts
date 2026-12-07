// O XP de cada ação (docs/regras-do-jogo.md, "XP"; docs/features/ql-05-xp-e-niveis.feature).
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";

const XP_DE_CONCLUIR: Record<Midia, number> = { filme: 500, serie: 1500, livro: 1500, jogo: 2000 };

export function xpDeConcluir(midia: Midia): number {
  return XP_DE_CONCLUIR[midia];
}

/** O que importa num item do backlog para o XP. */
export type EstadoDoItem = { midia: Midia; status: StatusDoItem; nota: number | null };

/** Quanto XP a primeira nota de um item concluído dá. */
export const XP_DA_NOTA = 200;

/**
 * O XP que um item vale agora: o XP da mídia, se está concluído, mais o da nota, se tem.
 * Concluir de novo e trocar a nota não somam, e desmarcar ou tirar do backlog estornam: o XP
 * acaba sempre igual ao estado (docs/regras-do-jogo.md). null é um item fora do backlog.
 */
export function xpDoItem(item: EstadoDoItem | null): number {
  if (item === null || item.status !== "concluido") return 0;
  return xpDeConcluir(item.midia) + (item.nota === null ? 0 : XP_DA_NOTA);
}

/** Um lançamento de XP: positivo ao ganhar, negativo no estorno. */
export type EventoDeXp = { motivo: "conclusao" | "nota"; xp: number };

export function eventosDeXp(antes: EstadoDoItem | null, depois: EstadoDoItem | null): EventoDeXp[] {
  return [{ motivo: "conclusao", xp: xpDoItem(depois) - xpDoItem(antes) }];
}
