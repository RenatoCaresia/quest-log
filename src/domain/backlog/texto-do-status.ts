// O status com a data no card e na página do item: "Lendo · desde 12 de novembro"
// (docs/features/ql-04-backlog.feature). A data é a do fuso de quem usa.
import type { Midia } from "@/lib/busca/resultado";
import { dataDoDia } from "@/lib/quests/tela";
import { nomeDoStatus, type StatusDoItem } from "./status";

export type StatusComData = {
  status: StatusDoItem;
  midia: Midia;
  /** Quando o status foi registrado no app. */
  desde: Date;
  /** O dia que a pessoa disse ("2024-03-03"); sem ele, vale o do registro. */
  data?: string | null;
};
export type Relogio = { agora: Date; fuso: string };

export function textoDoStatus(item: StatusComData, relogio: Relogio): string {
  // Concluir e abandonar acontecem num dia ("em"); os outros status continuam ("desde").
  const preposicao = item.status === "concluido" || item.status === "abandonado" ? "em" : "desde";
  const data = item.data ? dataDoDia(item.data, relogio) : dataNoFuso(item.desde, relogio);
  return `${nomeDoStatus(item.status, item.midia)} · ${preposicao} ${data}`;
}

/** "12 de novembro" no fuso de quem usa, com o ano só quando não é o de agora; "1º de" no dia 1. */
export function dataNoFuso(quando: Date, relogio: Relogio): string {
  const ano = (instante: Date) => new Intl.DateTimeFormat("pt-BR", { timeZone: relogio.fuso, year: "numeric" }).format(instante);
  const outroAno = ano(quando) !== ano(relogio.agora);
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: relogio.fuso,
    day: "numeric",
    month: "long",
    ...(outroAno ? { year: "numeric" } : {}),
  })
    .format(quando)
    .replace(/^1 de/, "1º de");
}
