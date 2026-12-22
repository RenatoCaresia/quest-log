// "Metas e quests" no Perfil (QL-13, fatia 6): o que a tela de Quests já mostra, só para ver.
// Critérios em docs/features/ql-13-perfil.feature. As regras estão em src/domain/quests/.
import { dataNoFuso, type Relogio } from "@/domain/datas";
import { anosDaNovaMeta } from "@/domain/quests/metas";
import { questsNaTela, tituloDaQuest, xp, type CartaoDaQuest, type QuestDeQuemEntrou } from "@/lib/quests/tela";
import { metasNaTela, tituloDaMeta, type CartaoDaMeta, type MetaDeQuemEntrou } from "@/lib/quests/tela-das-metas";

/** Quantas completadas o Perfil mostra; as outras ficam na tela de Quests. */
export const COMPLETADAS_NO_PERFIL = 3;

/** Uma meta ou uma quest completada: "Concluir 3 jogos em 30 dias", "13 de dezembro", "+3.000 XP". */
export type Completada = { id: string; titulo: string; dia: string; xp: string };

export type MetasEQuestsNaTela = {
  /** As metas do ano de hoje e, em dezembro, as do seguinte. Um ano sem meta não aparece. */
  anos: { titulo: string; metas: CartaoDaMeta[] }[];
  ativas: CartaoDaQuest[];
  completadas: Completada[];
};

/**
 * As três partes da seção, ou null quando não há nenhuma: a tela mostra o convite. O que falhou e o que a
 * pessoa desistiu ficam só na tela de Quests. A meta batida que já está na parte das metas não se repete nas
 * completadas.
 */
export function metasEQuestsNaTela(
  { quests, metas, paginasPorAno }: { quests: readonly QuestDeQuemEntrou[]; metas: readonly MetaDeQuemEntrou[]; paginasPorAno: ReadonlyMap<number, number> },
  relogio: Relogio,
): MetasEQuestsNaTela | null {
  const abertos = anosDaNovaMeta(relogio);
  const anos = metasNaTela(metas, [], paginasPorAno, relogio)
    .filter(({ ano }) => abertos.includes(ano))
    .map(({ ano, lugares }) => ({ titulo: `Metas de ${ano}`, metas: lugares.flatMap(({ meta }) => (meta ? [meta] : [])) }))
    .filter((ano) => ano.metas.length > 0);
  const { ativas } = questsNaTela(quests, relogio);
  const completadas = [
    ...quests.map(({ id, andamento, ...quest }) => ({ id, andamento, titulo: tituloDaQuest(quest) })),
    ...metas.filter(({ ano }) => !abertos.includes(ano)).map((meta) => ({ id: meta.id, andamento: meta.andamento, titulo: `${tituloDaMeta(meta)} em ${meta.ano}` })),
  ]
    // Só a completada tem o dia em que completou.
    .flatMap(({ id, titulo, andamento: { completadaEm, recompensa } }) =>
      completadaEm !== null ? [{ id, titulo, em: new Date(completadaEm), xp: `+${xp(recompensa ?? 0)}` }] : [],
    )
    .sort((a, b) => b.em.getTime() - a.em.getTime())
    .slice(0, COMPLETADAS_NO_PERFIL)
    .map(({ em, ...completada }) => ({ ...completada, dia: dataNoFuso(em, relogio) }));
  return anos.length + ativas.length + completadas.length === 0 ? null : { anos, ativas, completadas };
}
