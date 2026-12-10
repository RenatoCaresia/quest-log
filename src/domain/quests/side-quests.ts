// As side quests (docs/regras-do-jogo.md, "Side quests"; docs/features/ql-07-quests-e-metas.feature).
// Uma quest tem mídia (ou qualquer uma), quantidade e prazo. Ela conta os itens concluídos agora
// cuja primeira conclusão caiu entre a criação e o fim do prazo, e o estado sai disso: como o XP,
// a quest segue o estado atual dos itens. O banco faz a mesma conta, num gatilho
// (supabase/migrations/…_side_quests.sql), e os dois são testados com os mesmos casos.
import type { Midia } from "@/lib/busca/resultado";

/** Uma quest que a pessoa está montando: null na mídia é "qualquer uma". */
export type NovaSideQuest = { midia: Midia | null; quantidade: number; dias: number };

/** O que impede criar a quest: a quantidade, o prazo ou o limite de quests ativas. */
export type ProblemaDaNovaQuest = "quantidade" | "prazo" | "limite";

/** O que impede criar a quest, ou null se ela pode ser criada. */
export function problemaDaNovaQuest(_nova: NovaSideQuest, _ativas: number): ProblemaDaNovaQuest | null {
  return null;
}
