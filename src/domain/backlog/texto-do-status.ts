// O status com a data no card e na página do item: "Lendo · desde 12 de novembro"
// (docs/features/ql-04-backlog.feature). A data é a do fuso de quem usa.
import type { Midia } from "@/lib/busca/resultado";
import { nomeDoStatus, type StatusDoItem } from "./status";

export type StatusComData = { status: StatusDoItem; midia: Midia; desde: Date };
export type Relogio = { agora: Date; fuso: string };

export function textoDoStatus(item: StatusComData, relogio: Relogio): string {
  const ano = (quando: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: relogio.fuso, year: "numeric" }).format(quando);
  const outroAno = ano(item.desde) !== ano(relogio.agora);
  const data = new Intl.DateTimeFormat("pt-BR", {
    timeZone: relogio.fuso,
    day: "numeric",
    month: "long",
    ...(outroAno ? { year: "numeric" } : {}),
  })
    .format(item.desde)
    .replace(/^1 de/, "1º de");
  // Concluir e abandonar acontecem num dia ("em"); os outros status continuam ("desde").
  const preposicao = item.status === "concluido" || item.status === "abandonado" ? "em" : "desde";
  return `${nomeDoStatus(item.status, item.midia)} · ${preposicao} ${data}`;
}
