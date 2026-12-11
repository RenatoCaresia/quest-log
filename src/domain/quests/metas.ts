// As metas anuais (docs/regras-do-jogo.md, "Metas anuais"; docs/features/ql-07-quests-e-metas.feature).
// Uma meta por mídia em cada ano, com a quantidade de itens. Ela conta os itens concluídos agora
// cuja primeira conclusão caiu no ano da meta (decidido em 11/12/2026), inclusive os de antes de
// ela ser criada. Como a side quest, o estado sai dos itens de agora; o banco faz a mesma conta,
// num gatilho (supabase/migrations/…_metas_anuais.sql), e os dois são testados com os mesmos casos.
import type { Relogio } from "@/domain/backlog/texto-do-status";
import { xpDeConcluir } from "@/domain/progressao/xp";
import { diaNoFuso } from "./side-quests";
import type { Midia } from "@/lib/busca/resultado";

/** Uma meta que a pessoa está montando. */
export type NovaMeta = { midia: Midia; quantidade: number; ano: number };

/** O que impede criar a meta. */
export type ProblemaDaNovaMeta = "ano" | "ja-existe" | "quantidade" | "pedir-mais";

/**
 * O que já se sabe na hora de criar: os anos em que dá para criar meta (anosDaNovaMeta), quantos
 * itens da mídia a pessoa já concluiu no ano e se ela já tem a meta dessa mídia nesse ano.
 */
export type ContextoDaNovaMeta = { anos: readonly number[]; concluidosNoAno: number; jaTemMeta?: boolean };

/** A quantidade de itens de uma meta vai de 1 a 100. */
export const QUANTIDADE_DA_META = { minima: 1, maxima: 100 } as const;

/**
 * O que impede criar a meta, ou null se ela pode ser criada: o ano, a meta que já existe, a
 * quantidade e, por último, pedir mais do que já foi concluído no ano.
 */
export function problemaDaNovaMeta(nova: NovaMeta, contexto: ContextoDaNovaMeta): ProblemaDaNovaMeta | null {
  // O ano vem primeiro: a meta é do ano de hoje ou, em dezembro, do seguinte.
  if (!contexto.anos.includes(nova.ano)) return "ano";
  // Uma meta por mídia em cada ano: com ela, não adianta acertar a quantidade.
  if (contexto.jaTemMeta) return "ja-existe";
  if (!noIntervalo(nova.quantidade, QUANTIDADE_DA_META.minima, QUANTIDADE_DA_META.maxima)) return "quantidade";
  // A meta pede mais do que já foi concluído no ano: criar uma meta nunca dá XP na hora
  // (decidido em 10/12/2026).
  if (nova.quantidade <= contexto.concluidosNoAno) return "pedir-mais";
  return null;
}

/** Um número inteiro entre o mínimo e o máximo, os dois incluídos. */
function noIntervalo(valor: number, minimo: number, maximo: number): boolean {
  return Number.isInteger(valor) && valor >= minimo && valor <= maximo;
}

/** Os anos em que dá para criar uma meta agora: o de hoje e, em dezembro, também o seguinte. */
export function anosDaNovaMeta(relogio: Relogio): number[] {
  // "2026-12-01": o dia de hoje no fuso de quem usa (23h de 30/11 em São Paulo ainda é novembro).
  const [ano, mes] = diaNoFuso(relogio.agora, relogio.fuso).split("-").map(Number);
  return mes === 12 ? [ano, ano + 1] : [ano];
}

/** A recompensa de uma meta: metade do XP base dos itens pedidos, como a side quest. */
export function recompensaDaMeta(meta: Pick<NovaMeta, "midia" | "quantidade">): number {
  return (xpDeConcluir(meta.midia) * meta.quantidade) / 2;
}
