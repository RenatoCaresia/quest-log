// "Metas e quests" no Perfil (QL-13, fatia 6): o que a tela de Quests já mostra, só para ver.
// Critérios em docs/features/ql-13-perfil.feature. As regras estão em src/domain/quests/.
import type { Relogio } from "@/domain/datas";
import type { QuestDeQuemEntrou, CartaoDaQuest } from "@/lib/quests/tela";
import type { CartaoDaMeta, MetaDeQuemEntrou } from "@/lib/quests/tela-das-metas";

/** Uma meta ou uma quest completada: "Concluir 3 jogos em 30 dias", "13 de dezembro", "+3.000 XP". */
export type Completada = { id: string; titulo: string; dia: string; xp: string };

export type MetasEQuestsNaTela = {
  /** As metas do ano de hoje e, em dezembro, as do seguinte. Um ano sem meta não aparece. */
  anos: { titulo: string; metas: CartaoDaMeta[] }[];
  ativas: CartaoDaQuest[];
  completadas: Completada[];
};

export function metasEQuestsNaTela(
  { quests, metas, paginasPorAno }: { quests: readonly QuestDeQuemEntrou[]; metas: readonly MetaDeQuemEntrou[]; paginasPorAno: ReadonlyMap<number, number> },
  relogio: Relogio,
): MetasEQuestsNaTela | null {
  void [quests, metas, paginasPorAno, relogio];
  return null;
}
