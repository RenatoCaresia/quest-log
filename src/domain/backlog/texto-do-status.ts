// O status com a data no card e na página do item: "Lendo · desde 12 de novembro"
// (docs/features/ql-04-backlog.feature). A data é a do fuso de quem usa.
import type { Midia } from "@/lib/busca/resultado";
import { nomeDoStatus, type StatusDoItem } from "./status";

export type StatusComData = { status: StatusDoItem; midia: Midia; desde: Date };
export type Relogio = { agora: Date; fuso: string };

export function textoDoStatus(item: StatusComData, relogio: Relogio): string {
  const data = new Intl.DateTimeFormat("pt-BR", { timeZone: relogio.fuso, day: "numeric", month: "long" }).format(item.desde);
  return `${nomeDoStatus(item.status, item.midia)} · desde ${data}`;
}
