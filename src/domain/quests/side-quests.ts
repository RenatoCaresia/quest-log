// As side quests (docs/regras-do-jogo.md, "Side quests"; docs/features/ql-07-quests-e-metas.feature).
// Uma quest tem mídia (ou qualquer uma), quantidade e prazo. Ela conta os itens concluídos agora
// cuja primeira conclusão caiu entre a criação e o fim do prazo, e o estado sai disso: como o XP,
// a quest segue o estado atual dos itens. O banco faz a mesma conta, num gatilho
// (supabase/migrations/…_side_quests.sql), e os dois são testados com os mesmos casos.
import type { StatusDoItem } from "@/domain/backlog/status";
import { diaNoFuso, type Relogio } from "@/domain/datas";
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

/** Quantos dias faltam para o último dia de um prazo, sem contar hoje (decidido em 15/12/2026): no último dia, 0. */
export function diasQueFaltam(relogio: Relogio, ultimoDia: string): number {
  return (Date.parse(ultimoDia) - Date.parse(diaNoFuso(relogio.agora, relogio.fuso))) / UM_DIA;
}

/**
 * Uma side quest criada. O fim do prazo é o instante em que o último dia acaba (a meia-noite
 * seguinte, no fuso de quem criou): o banco grava junto com a quest.
 */
export type SideQuest = {
  midia: Midia | null;
  quantidade: number;
  criadaEm: string;
  terminaEm: string;
  desistidaEm: string | null;
};

/** O que importa num item do backlog para as quests. */
export type ItemParaQuests = {
  midia: Midia;
  status: StatusDoItem;
  /** Quando o item foi concluído pela primeira vez, mesmo que tenha sido desmarcado depois; null se nunca foi. */
  primeiraConclusao: string | null;
};

export type EstadoDaQuest = "ativa" | "completada" | "falhou" | "desistida";

/** Onde a quest está: o estado, o placar ("1 / 3"), quando foi completada e a recompensa. */
export type AndamentoDaQuest = {
  estado: EstadoDaQuest;
  placar: { atual: number; meta: number };
  completadaEm: string | null;
  recompensa: number | null;
};

/** O andamento de uma quest pelos itens de agora. */
export function andamentoDaQuest(quest: SideQuest, itens: readonly ItemParaQuests[], agora: Date): AndamentoDaQuest {
  // Os que contam, do primeiro concluído ao último: a quest completa no item da quantidade pedida.
  const contados = daPrimeiraConclusaoAUltima(itensQueContam(quest, itens));
  const placar = { atual: Math.min(contados.length, quest.quantidade), meta: quest.quantidade };
  // Quem desistiu não completa mais: a quest sai da lista, sem XP (decidido em 10/12/2026).
  if (quest.desistidaEm !== null) return { estado: "desistida", placar, completadaEm: null, recompensa: recompensaDaNovaQuest(quest) };
  const ultimo = contados[quest.quantidade - 1];
  if (ultimo !== undefined) {
    // Com qualquer mídia, a recompensa é a metade da soma do XP dos itens que completaram a quest.
    const completaram = contados.slice(0, quest.quantidade);
    const recompensa = recompensaDaNovaQuest(quest) ?? completaram.reduce((soma, item) => soma + xpDeConcluir(item.midia), 0) / 2;
    return { estado: "completada", placar, completadaEm: ultimo.primeiraConclusao, recompensa };
  }
  // Sem completar, o prazo vencido faz a quest falhar, sem perder XP.
  const estado = agora.getTime() >= Date.parse(quest.terminaEm) ? "falhou" : "ativa";
  return { estado, placar, completadaEm: null, recompensa: recompensaDaNovaQuest(quest) };
}

/**
 * Quanto XP a quest deixa de valer quando os itens vão de antes para depois: a pergunta de
 * desmarcar soma isso para cada quest (decidido em 10/12/2026).
 */
export function xpQueAQuestPerde(quest: SideQuest, antes: readonly ItemParaQuests[], depois: readonly ItemParaQuests[], agora: Date): number {
  // O que a quest vale: a recompensa, se está completada; senão, nada.
  const vale = (itens: readonly ItemParaQuests[]) => {
    const andamento = andamentoDaQuest(quest, itens, agora);
    return andamento.estado === "completada" ? (andamento.recompensa ?? 0) : 0;
  };
  return vale(antes) - vale(depois);
}

type QueConta<Item extends ItemParaQuests> = Item & { primeiraConclusao: string };

/**
 * Os itens que contam para a quest: da mídia pedida (ou de qualquer uma), concluídos agora, e
 * concluídos pela primeira vez entre a criação e o fim do prazo (decidido em 01/12/2026). Um item
 * concluído antes da quest, desmarcado e concluído de novo depois, não conta.
 */
function itensQueContam<Item extends ItemParaQuests>(quest: SideQuest, itens: readonly Item[]): QueConta<Item>[] {
  const criada = Date.parse(quest.criadaEm);
  const termina = Date.parse(quest.terminaEm);
  return itens.filter((item): item is QueConta<Item> => {
    if (item.status !== "concluido" || item.primeiraConclusao === null) return false;
    if (quest.midia !== null && item.midia !== quest.midia) return false;
    const primeira = Date.parse(item.primeiraConclusao);
    return primeira >= criada && primeira < termina;
  });
}

/** Os itens que contam, do primeiro concluído ao último. */
export function daPrimeiraConclusaoAUltima<Item extends { primeiraConclusao: string }>(contados: readonly Item[]): Item[] {
  return [...contados].sort((a, b) => Date.parse(a.primeiraConclusao) - Date.parse(b.primeiraConclusao));
}

/**
 * Os itens que completaram a quest, na ordem em que a comemoração os mostra (decidido em 21/12/2026).
 * `deAgora` é o que a pessoa acabou de concluir.
 */
export function osQueCompletaramAQuest<Item extends ItemParaQuests>(quest: SideQuest, itens: readonly Item[], deAgora: Item | undefined): Item[] {
  return comODeAgoraNoFim(itensQueContam(quest, itens), quest.quantidade, deAgora);
}

/**
 * Os itens pedidos, do primeiro concluído ao último, com o de agora fechando: ele é o último mesmo
 * quando já tinha contado, foi desmarcado e concluído de novo.
 */
export function comODeAgoraNoFim<Item extends { primeiraConclusao: string }>(contados: readonly Item[], quantidade: number, deAgora: unknown): Item[] {
  const emOrdem = daPrimeiraConclusaoAUltima(contados);
  const agora = emOrdem.filter((item) => item === deAgora);
  const outros = emOrdem.filter((item) => item !== deAgora);
  return [...outros.slice(0, quantidade - agora.length), ...agora];
}
