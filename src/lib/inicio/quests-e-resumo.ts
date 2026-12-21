// As quests e as metas ativas no Início (QL-08):
// docs/features/ql-08-inicio-e-perfil.feature.
import type { Midia } from "@/lib/busca/resultado";
import type { CartaoDaQuest } from "@/lib/quests/tela";
import type { AnoDasMetas } from "@/lib/quests/tela-das-metas";

/** Uma quest ou uma meta ativa no Início, com o que a tela de Quests mostra dela. */
export type QuestNoInicio = Pick<CartaoDaQuest, "id" | "titulo" | "placar" | "fracao" | "prazo" | "ate" | "recompensa" | "andamentoFalado"> & {
  /** A mídia da cor da barra; null na quest de qualquer mídia. */
  midia: Midia | null;
};

/**
 * O que entra em "Quests" no Início: as side quests ativas, na ordem da tela de Quests (do prazo
 * mais perto para o mais longe), e depois as metas ativas do ano de hoje, na ordem das metas.
 * As completadas, as que falharam, as desistidas e as metas de outros anos ficam na tela de Quests.
 */
export function questsNoInicio(ativas: readonly CartaoDaQuest[], anos: readonly AnoDasMetas[], anoDeHoje: number): QuestNoInicio[] {
  const metas = (anos.find((ano) => ano.ano === anoDeHoje)?.lugares ?? []).flatMap((lugar) =>
    lugar.meta !== null && lugar.meta.estado === "ativa" ? [lugar.meta] : [],
  );
  return [...ativas.filter((quest) => quest.estado === "ativa"), ...metas].map(
    ({ id, titulo, midia, placar, fracao, prazo, ate, recompensa, andamentoFalado }) => ({ id, titulo, midia, placar, fracao, prazo, ate, recompensa, andamentoFalado }),
  );
}
