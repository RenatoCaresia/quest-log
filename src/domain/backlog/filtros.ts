// Os filtros do Backlog (QL-04, docs/features/ql-04-backlog.feature, regra "os filtros de
// mídia, status, favoritos e ano se combinam"). Os filtros se somam; o ano é o da conclusão
// atual, no fuso de quem usa.
import type { Midia } from "@/lib/busca/resultado";
import type { StatusDoItem } from "./status";

/** Os filtros escolhidos; null (ou false) é "sem esse filtro". */
export type FiltrosDoBacklog = {
  midia: Midia | null;
  status: StatusDoItem | null;
  soFavoritos: boolean;
  /** "Concluídos em": o ano da conclusão atual, no fuso de quem usa. */
  ano: number | null;
};

export const SEM_FILTROS: FiltrosDoBacklog = { midia: null, status: null, soFavoritos: false, ano: null };

/** O que os filtros olham em cada item. */
export type ItemFiltravel = {
  midia: Midia;
  status: StatusDoItem;
  favorito: boolean;
  /** Desde quando está no status atual; para Concluído, a data da conclusão (ISO 8601). */
  statusDesde: string;
};

/** Os itens que passam por todos os filtros, na ordem em que vieram. */
export function filtrarBacklog<T extends ItemFiltravel>(itens: readonly T[], filtros: FiltrosDoBacklog, _fuso: string): T[] {
  return itens.filter(
    (item) =>
      (filtros.midia === null || item.midia === filtros.midia) &&
      (filtros.status === null || item.status === filtros.status) &&
      (!filtros.soFavoritos || item.favorito),
  );
}
