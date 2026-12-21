// As metas anuais (docs/regras-do-jogo.md, "Metas anuais"; docs/features/ql-07-quests-e-metas.feature).
// Uma meta por mídia em cada ano, com a quantidade de itens. Ela conta os itens concluídos agora
// cuja primeira conclusão caiu no ano da meta (decidido em 11/12/2026), inclusive os de antes de
// ela ser criada. Como a side quest, o estado sai dos itens de agora; o banco faz a mesma conta,
// num gatilho (supabase/migrations/…_metas_anuais.sql), e os dois são testados com os mesmos casos.
import { diaNoFuso, type Relogio } from "@/domain/datas";
import { xpDeConcluir } from "@/domain/progressao/xp";
import { comODeAgoraNoFim, daPrimeiraConclusaoAUltima, type ItemParaQuests } from "./side-quests";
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

/**
 * Uma meta criada. O ano vai de comecaEm (a meia-noite de 1º de janeiro, no fuso de quem criou)
 * até terminaEm (a de 1º de janeiro do ano seguinte): o banco grava os dois junto com a meta.
 */
export type MetaAnual = { midia: Midia; quantidade: number; comecaEm: string; terminaEm: string };

export type EstadoDaMeta = "ativa" | "completada" | "falhou";

/**
 * Onde a meta está: o estado, o placar ("5 / 24", que passa da quantidade depois de completada:
 * "31 / 30"), quando foi completada e a recompensa.
 */
export type AndamentoDaMeta = {
  estado: EstadoDaMeta;
  placar: { atual: number; meta: number };
  completadaEm: string | null;
  recompensa: number;
};

/** O andamento de uma meta pelos itens de agora. */
export function andamentoDaMeta(meta: MetaAnual, itens: readonly ItemParaQuests[], agora: Date): AndamentoDaMeta {
  // Os que contam, do primeiro concluído ao último: a meta completa no item da quantidade pedida.
  const contados = daPrimeiraConclusaoAUltima(itensQueContam(meta, itens));
  const placar = { atual: contados.length, meta: meta.quantidade };
  const recompensa = recompensaDaMeta(meta);
  const ultimo = contados[meta.quantidade - 1];
  if (ultimo !== undefined) return { estado: "completada", placar, completadaEm: ultimo.primeiraConclusao, recompensa };
  // Sem completar, o fim do ano faz a meta falhar, sem perder XP.
  const estado = agora.getTime() >= Date.parse(meta.terminaEm) ? "falhou" : "ativa";
  return { estado, placar, completadaEm: null, recompensa };
}

/**
 * Quanto XP a meta deixa de valer quando os itens vão de antes para depois: a pergunta de
 * desmarcar soma isso com o das quests (decidido em 11/12/2026).
 */
export function xpQueAMetaPerde(meta: MetaAnual, antes: readonly ItemParaQuests[], depois: readonly ItemParaQuests[], agora: Date): number {
  // O que a meta vale: a recompensa, se está completada; senão, nada.
  const vale = (itens: readonly ItemParaQuests[]) => {
    const andamento = andamentoDaMeta(meta, itens, agora);
    return andamento.estado === "completada" ? andamento.recompensa : 0;
  };
  return vale(antes) - vale(depois);
}

/**
 * Os itens que contam para a meta: da mídia dela, concluídos agora, e concluídos pela primeira vez
 * no ano da meta (decidido em 11/12/2026).
 */
function itensQueContam<Item extends ItemParaQuests>(meta: Omit<MetaAnual, "quantidade">, itens: readonly Item[]): QueConta<Item>[] {
  const comeca = Date.parse(meta.comecaEm);
  const termina = Date.parse(meta.terminaEm);
  return itens.filter((item): item is QueConta<Item> => {
    if (item.status !== "concluido" || item.primeiraConclusao === null || item.midia !== meta.midia) return false;
    const primeira = Date.parse(item.primeiraConclusao);
    return primeira >= comeca && primeira < termina;
  });
}

type QueConta<Item extends ItemParaQuests> = Item & { primeiraConclusao: string };

/**
 * O ano no fuso de quem usa, como o banco grava na meta: da meia-noite de 1º de janeiro à de 1º
 * de janeiro do ano seguinte.
 */
export function periodoDoAno(ano: number, fuso: string): Pick<MetaAnual, "comecaEm" | "terminaEm"> {
  return { comecaEm: meiaNoiteDe1DeJaneiro(ano, fuso), terminaEm: meiaNoiteDe1DeJaneiro(ano + 1, fuso) };
}

/** O instante da meia-noite de 1º de janeiro no fuso, em ISO. */
function meiaNoiteDe1DeJaneiro(ano: number, fuso: string): string {
  // A meia-noite em UTC, menos quanto o relógio do fuso está adiantado, pelo adiantamento de dois
  // instantes. Num fuso que mudou de horário bem na virada, a meia-noite pode não existir ou
  // existir duas vezes: vale o primeiro instante que já é 1º de janeiro.
  const emUtc = Date.UTC(ano, 0, 1);
  const primeiro = emUtc - adiantamento(emUtc, fuso);
  const segundo = emUtc - adiantamento(primeiro, fuso);
  const jaE1DeJaneiro = [primeiro, segundo].filter((instante) => diaNoFuso(new Date(instante), fuso) === `${ano}-01-01`);
  return new Date(Math.min(...jaE1DeJaneiro)).toISOString();
}

/** Quanto o relógio do fuso está adiantado em relação a UTC, num instante, em milissegundos. */
function adiantamento(instante: number, fuso: string): number {
  // { year: 2026, month: 1, day: 1, hour: 0, … } no relógio do fuso.
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: fuso,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
      second: "numeric",
    })
      .formatToParts(instante)
      .map((parte) => [parte.type, Number(parte.value)]),
  );
  const noRelogio = Date.UTC(partes.year, partes.month - 1, partes.day, partes.hour, partes.minute, partes.second);
  return noRelogio - Math.floor(instante / 1000) * 1000;
}

/**
 * Quantos itens da mídia contam no ano: o que a meta nova precisa passar ("Você já assistiu 5
 * filmes em 2026"). É a mesma conta do placar da meta.
 */
export function concluidosNoAno(ano: Omit<MetaAnual, "quantidade">, itens: readonly ItemParaQuests[]): number {
  return itensQueContam(ano, itens).length;
}

/** Os itens que completaram a meta, na ordem em que entram na estante do ano, como na side quest. */
export function osQueCompletaramAMeta<Item extends ItemParaQuests>(meta: MetaAnual, itens: readonly Item[], deAgora: Item | undefined): Item[] {
  return comODeAgoraNoFim(itensQueContam(meta, itens), meta.quantidade, deAgora);
}
