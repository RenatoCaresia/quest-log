// As side quests (docs/regras-do-jogo.md, "Side quests"; docs/features/ql-07-quests-e-metas.feature).
// Uma quest tem mídia (ou qualquer uma), quantidade e prazo. Ela conta os itens concluídos agora
// cuja primeira conclusão caiu entre a criação e o fim do prazo, e o estado sai disso: como o XP,
// a quest segue o estado atual dos itens. O banco faz a mesma conta, num gatilho
// (supabase/migrations/…_side_quests.sql), e os dois são testados com os mesmos casos.
import type { Relogio } from "@/domain/backlog/texto-do-status";
import { xpDeConcluir } from "@/domain/progressao/xp";
import type { Midia } from "@/lib/busca/resultado";

/** Uma quest que a pessoa está montando: null na mídia é "qualquer uma". */
export type NovaSideQuest = { midia: Midia | null; quantidade: number; dias: number };

/** O que impede criar a quest: a quantidade, o prazo ou o limite de quests ativas. */
export type ProblemaDaNovaQuest = "quantidade" | "prazo" | "limite";

/** A quantidade de itens de uma quest vai de 1 a 10. */
export const QUANTIDADE_DA_QUEST = { minima: 1, maxima: 10 } as const;

/** O prazo vai de 1 a 90 dias, e hoje conta como o 1º dia (decidido em 10/12/2026). */
export const PRAZO_DA_QUEST = { minimo: 1, maximo: 90 } as const;

/** No máximo 3 quests ativas ao mesmo tempo. O limite vale para criar (decidido em 10/12/2026). */
export const QUESTS_ATIVAS_NO_MAXIMO = 3;

/**
 * O que impede criar a quest, ou null se ela pode ser criada. O limite vem primeiro: com 3
 * quests ativas, não adianta acertar a quantidade nem o prazo.
 */
export function problemaDaNovaQuest(nova: NovaSideQuest, ativas: number): ProblemaDaNovaQuest | null {
  if (ativas >= QUESTS_ATIVAS_NO_MAXIMO) return "limite";
  if (!noIntervalo(nova.quantidade, QUANTIDADE_DA_QUEST.minima, QUANTIDADE_DA_QUEST.maxima)) return "quantidade";
  if (!noIntervalo(nova.dias, PRAZO_DA_QUEST.minimo, PRAZO_DA_QUEST.maximo)) return "prazo";
  return null;
}

/** Um número inteiro entre o mínimo e o máximo, os dois incluídos. */
function noIntervalo(valor: number, minimo: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

/**
 * A recompensa de uma quest: metade do XP base dos itens pedidos. Com qualquer mídia, ela só se
 * sabe ao completar, pelos itens que contaram: até lá, null ("a calcular").
 */
export function recompensaDaNovaQuest(nova: Pick<NovaSideQuest, "midia" | "quantidade">): number | null {
  if (nova.midia === null) return null;
  return (xpDeConcluir(nova.midia) * nova.quantidade) / 2;
}

/**
 * O último dia de uma quest criada agora, no fuso de quem usa ("2027-01-08"). Hoje conta como o
 * 1º dia: uma quest de 1 dia vai até hoje, às 23:59 (decidido em 10/12/2026).
 */
export function ultimoDiaDeUmaNovaQuest(relogio: Relogio, dias: number): string {
  const hoje = Date.parse(diaNoFuso(relogio.agora, relogio.fuso));
  return new Date(hoje + (dias - 1) * UM_DIA).toISOString().slice(0, 10);
}

const UM_DIA = 86_400_000;

/** A data de um instante no fuso de quem usa, como "2026-12-10": 23h em São Paulo ainda é hoje. */
function diaNoFuso(instante: Date, fuso: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).format(instante);
}
