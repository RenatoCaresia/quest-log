// O XP no banco (QL-05). Só roda no servidor: usa a sessão dos cookies, e o banco soma só os
// eventos de quem entrou. Quem grava o XP é o próprio banco, num gatilho, junto com a mudança
// no backlog (supabase/migrations/20261207120000_xp.sql).
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";
import { conquistasDesbloqueadas } from "@/lib/conquistas/servidor";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/**
 * O XP total de quem entrou antes e depois de uma mudança no backlog, para o aviso, e as
 * conquistas que ela desbloqueou (QL-06), que já estão no XP de depois.
 */
export type MudancaDeXp = { antes: number; depois: number; conquistas?: Conquista[] };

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
 * Grava uma mudança no backlog e mede o XP e as conquistas antes e depois dela. Sem as duas
 * medidas do XP, a mudança vale do mesmo jeito, só sem o aviso de XP; sem as das conquistas,
 * o aviso mostra o XP todo junto, sem dizer quais conquistas vieram.
 */
export async function gravarMedindoOXp(
  supabase: Cliente,
  gravar: () => Promise<boolean>,
): Promise<{ gravou: boolean; xp?: MudancaDeXp }> {
  const [antes, jaTinha] = await Promise.all([xpTotal(supabase), conquistasDesbloqueadas(supabase)]);
  const gravou = await gravar();
  if (!gravou || antes === null) return { gravou };
  const [depois, temAgora] = await Promise.all([xpTotal(supabase), jaTinha && conquistasDesbloqueadas(supabase)]);
  if (depois === null) return { gravou };
  const conquistas = jaTinha && temAgora ? CONQUISTAS.filter((conquista) => temAgora.has(conquista) && !jaTinha.has(conquista)) : [];
  return { gravou, xp: { antes, depois, conquistas } };
}
