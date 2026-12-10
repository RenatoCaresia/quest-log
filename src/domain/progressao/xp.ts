// O XP de cada ação (docs/regras-do-jogo.md, "XP"; docs/features/ql-05-xp-e-niveis.feature).
// O XP de um item é sempre o do estado atual dele: concluir de novo e trocar a nota não somam,
// e desmarcar ou tirar do backlog estornam. O banco grava os mesmos eventos, num gatilho
// (supabase/migrations/…_xp.sql), e os dois são testados com a mesma tabela.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";

const XP_DE_CONCLUIR: Record<Midia, number> = { filme: 500, serie: 1500, livro: 1500, jogo: 2000 };

/** Quanto XP a primeira nota de um item concluído dá. */
export const XP_DA_NOTA = 200;

/** Quanto XP cada conquista dá, uma vez só (QL-06). Quem grava é o banco, ao desbloquear. */
export const XP_DA_CONQUISTA = 500;

export function xpDeConcluir(midia: Midia): number {
  return XP_DE_CONCLUIR[midia];
}

/** O que importa num item do backlog para o XP. */
export type EstadoDoItem = { midia: Midia; status: StatusDoItem; nota: number | null };

/** Um lançamento de XP: positivo ao ganhar, negativo no estorno. */
export type EventoDeXp = { motivo: "conclusao" | "nota"; xp: number };

type Motivo = EventoDeXp["motivo"];

const MOTIVOS: readonly Motivo[] = ["conclusao", "nota"];

/** O XP que um item vale agora, separado pelo motivo. null é um item fora do backlog. */
function xpPorMotivo(item: EstadoDoItem | null): Record<Motivo, number> {
  if (item === null || item.status !== "concluido") return { conclusao: 0, nota: 0 };
  return { conclusao: xpDeConcluir(item.midia), nota: item.nota === null ? 0 : XP_DA_NOTA };
}

/** O XP que um item vale agora: o da mídia, se está concluído, mais o da nota, se tem. */
export function xpDoItem(item: EstadoDoItem | null): number {
  const { conclusao, nota } = xpPorMotivo(item);
  return conclusao + nota;
}

/**
 * Os eventos de XP de uma mudança no item: o que o depois vale a mais (ou a menos) que o antes,
 * por motivo. null é fora do backlog: adicionar vem de null, tirar vai para null.
 */
export function eventosDeXp(antes: EstadoDoItem | null, depois: EstadoDoItem | null): EventoDeXp[] {
  const de = xpPorMotivo(antes);
  const para = xpPorMotivo(depois);
  return MOTIVOS.map((motivo) => ({ motivo, xp: para[motivo] - de[motivo] })).filter((evento) => evento.xp !== 0);
}
