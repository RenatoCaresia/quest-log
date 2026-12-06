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
export function filtrarBacklog<T extends ItemFiltravel>(itens: readonly T[], filtros: FiltrosDoBacklog, fuso: string): T[] {
  return itens.filter(
    (item) =>
      (filtros.midia === null || item.midia === filtros.midia) &&
      (filtros.status === null || item.status === filtros.status) &&
      (!filtros.soFavoritos || item.favorito) &&
      (filtros.ano === null || (item.status === "concluido" && anoNoFuso(item.statusDesde, fuso) === filtros.ano)),
  );
}

/** O ano de um instante no fuso de quem usa: 23h de 31/12 em São Paulo já é 1º/1 em UTC. */
function anoNoFuso(instante: string, fuso: string): number {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: fuso, year: "numeric" }).format(new Date(instante)));
}

/** Os anos de "Concluídos em": os que têm alguma conclusão, sem repetir, do mais novo ao mais antigo. */
export function anosDeConclusao(itens: readonly ItemFiltravel[], fuso: string): number[] {
  const anos = new Set(itens.filter((item) => item.status === "concluido").map((item) => anoNoFuso(item.statusDesde, fuso)));
  return [...anos].sort((a, b) => b - a);
}

/** Quantos itens há em cada status e no total, para os números da folha "Mostrar". */
export function contarPorStatus(itens: readonly ItemFiltravel[]): Record<StatusDoItem | "todos", number> {
  const contagem = { todos: itens.length, quero: 0, em_andamento: 0, pausado: 0, concluido: 0, abandonado: 0 };
  for (const { status } of itens) contagem[status]++;
  return contagem;
}
