// O XP no banco (QL-05). Só roda no servidor: usa a sessão dos cookies, e o banco soma só os
// eventos de quem entrou. Quem grava o XP é o próprio banco, num gatilho, junto com a mudança
// no backlog (supabase/migrations/20261207120000_xp.sql), e é ele que diz o que cada mudança deu
// (supabase/migrations/20261216130000_resultado_da_acao.sql).
import type { ConquistaDeAgora } from "@/lib/conquistas/tela";
import { questsCompletadas } from "@/lib/quests/servidor";
import { metasCompletadas } from "@/lib/quests/servidor-das-metas";
import type { QuestCompletada } from "@/lib/quests/tela";
import type { MetaCompletada } from "@/lib/quests/tela-das-metas";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { lerResultado, type ResultadoDaAcao } from "./resultado";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/**
 * O XP total de quem entrou antes e depois de uma mudança no backlog, para o aviso, e as side quests
 * e metas que ela completou (QL-07) e as conquistas que descobriu (QL-06), que já estão no XP de depois.
 */
export type MudancaDeXp = {
  antes: number;
  depois: number;
  quests?: QuestCompletada[];
  metas?: MetaCompletada[];
  descobertas?: ConquistaDeAgora[];
};

/** O XP total de quem entrou: a soma dos eventos de XP. null se o banco não respondeu. */
export async function xpTotal(supabase: Cliente): Promise<number | null> {
  const { data, error } = await supabase.rpc("xp_total");
  if (error) {
    console.error("[XP] não deu para somar o XP", { codigo: error.code });
    return null;
  }
  return Number(data ?? 0);
}

/**
 * Muda um item de quem entrou e devolve o XP que só esta mudança deu, com as quests, as metas e as
 * conquistas dela: o que outra aba ganhar no mesmo instante não entra (QL-06). `mudancas` são as
 * colunas do item, com o valor novo, e o banco só aceita as que o app já podia mudar. null se não
 * gravou: um erro, uma mudança que as regras recusam ou um item que não é de quem pediu.
 */
export async function mudarItemMedindoOXp(supabase: Cliente, idNaFonte: string, mudancas: Record<string, unknown>): Promise<MudancaDeXp | null> {
  const { data, error } = await supabase.rpc("mudar_item", { item: idNaFonte, mudancas });
  if (error) console.error("[Backlog] não deu para mudar o item", { campos: Object.keys(mudancas), codigo: error.code });
  if (error || data === null) return null;
  const { quests, metas, ...resultado } = lerResultado(data as ResultadoDaAcao);
  const [questsDaAcao, metasDaAcao] = await Promise.all([questsCompletadas(supabase, quests), metasCompletadas(supabase, metas)]);
  return { ...resultado, quests: questsDaAcao, metas: metasDaAcao };
}
