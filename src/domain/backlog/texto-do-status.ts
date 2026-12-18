// O status com a data no card e na página do item: "Lendo · desde 12 de novembro"
// (docs/features/ql-04-backlog.feature). A data é a do fuso de quem usa.
import { dataDoDia, dataNoFuso, type Relogio } from "@/domain/datas";
import type { Midia } from "@/lib/busca/resultado";
import { nomeDoStatus, type StatusDoItem } from "./status";

export type StatusComData = {
  status: StatusDoItem;
  midia: Midia;
  /** Quando o status foi registrado no app. */
  desde: Date;
  /** O dia que a pessoa disse ("2024-03-03"); sem ele, vale o do registro. */
  data?: string | null;
};

/** Concluir e abandonar acontecem num dia ("em"); os outros status continuam ("desde"). */
export function aconteceNumDia(status: StatusDoItem): boolean {
  return status === "concluido" || status === "abandonado";
}

export function textoDoStatus(item: StatusComData, relogio: Relogio): string {
  const preposicao = aconteceNumDia(item.status) ? "em" : "desde";
  const data = item.data ? dataDoDia(item.data, relogio) : dataNoFuso(item.desde, relogio);
  return `${nomeDoStatus(item.status, item.midia)} · ${preposicao} ${data}`;
}
