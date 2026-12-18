// O que a janela "Mudar data" escreve (QL-04, docs/features/ql-04-backlog.feature).
import { nomeDoStatus, type StatusDoItem } from "@/domain/backlog/status";
import { aconteceNumDia } from "@/domain/backlog/texto-do-status";
import type { Midia } from "@/lib/busca/resultado";

/** "Concluído em que dia?" ou "Lendo desde que dia?", com o nome que a linha do status usa. */
export function perguntaDaData(status: StatusDoItem, midia: Midia): string {
  return `${nomeDoStatus(status, midia)} ${aconteceNumDia(status) ? "em" : "desde"} que dia?`;
}

/** Quando o banco não responde, a data volta para a de antes, e a tela diz isso. */
export const ERRO_DA_DATA = "Não deu para mudar a data agora. Tente de novo.";
