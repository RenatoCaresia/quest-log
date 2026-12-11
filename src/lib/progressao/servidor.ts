// O XP no banco (QL-05). Só roda no servidor: usa a sessão dos cookies, e o banco soma só os
// eventos de quem entrou. Quem grava o XP é o próprio banco, num gatilho, junto com a mudança
// no backlog (supabase/migrations/20261207120000_xp.sql).
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";
import { conquistasDesbloqueadas } from "@/lib/conquistas/servidor";
import { questsQueCompletaram, xpDasQuests } from "@/lib/quests/servidor";
import { metasQueCompletaram, xpDasMetas } from "@/lib/quests/servidor-das-metas";
import type { QuestCompletada } from "@/lib/quests/tela";
import type { MetaCompletada } from "@/lib/quests/tela-das-metas";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/**
 * O XP total de quem entrou antes e depois de uma mudança no backlog, para o aviso, as
 * conquistas que ela desbloqueou (QL-06) e as side quests e metas que ela completou (QL-07), que
 * já estão no XP de depois.
 */
export type MudancaDeXp = { antes: number; depois: number; conquistas?: Conquista[]; quests?: QuestCompletada[]; metas?: MetaCompletada[] };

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
 * Grava uma mudança no backlog e mede o XP, as conquistas e o XP das quests e das metas antes e
 * depois dela. Sem as duas medidas do XP, a mudança vale do mesmo jeito, só sem o aviso de XP; sem
 * as das conquistas, das quests ou das metas, o aviso mostra o XP todo junto, sem dizer de onde ele
 * veio.
 */
export async function gravarMedindoOXp(
  supabase: Cliente,
  gravar: () => Promise<boolean>,
): Promise<{ gravou: boolean; xp?: MudancaDeXp }> {
  const [antes, jaTinha, questsAntes, metasAntes] = await Promise.all([
    xpTotal(supabase),
    conquistasDesbloqueadas(supabase),
    xpDasQuests(supabase),
    xpDasMetas(supabase),
  ]);
  const gravou = await gravar();
  if (!gravou || antes === null) return { gravou };
  const [depois, temAgora, questsDepois, metasDepois] = await Promise.all([
    xpTotal(supabase),
    jaTinha && conquistasDesbloqueadas(supabase),
    questsAntes && xpDasQuests(supabase),
    metasAntes && xpDasMetas(supabase),
  ]);
  if (depois === null) return { gravou };
  const conquistas = jaTinha && temAgora ? CONQUISTAS.filter((conquista) => temAgora.has(conquista) && !jaTinha.has(conquista)) : [];
  const [quests, metas] = await Promise.all([
    questsAntes && questsDepois ? questsQueCompletaram(supabase, questsAntes, questsDepois) : [],
    metasAntes && metasDepois ? metasQueCompletaram(supabase, metasAntes, metasDepois) : [],
  ]);
  return { gravou, xp: { antes, depois, conquistas, quests, metas } };
}
