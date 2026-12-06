// O status com a data no card e na página do item: "Lendo · desde 12 de novembro"
// (docs/features/ql-04-backlog.feature). A data é a do fuso de quem usa.
import type { Midia } from "@/lib/busca/resultado";
import type { StatusDoItem } from "./status";

export type StatusComData = { status: StatusDoItem; midia: Midia; desde: Date };
export type Relogio = { agora: Date; fuso: string };

export function textoDoStatus(_item: StatusComData, _relogio: Relogio): string {
  return "";
}
