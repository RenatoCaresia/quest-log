// O XP no banco (QL-05). Só roda no servidor: usa a sessão dos cookies, e o banco soma só os
// eventos de quem entrou. Quem grava o XP é o próprio banco, num gatilho, junto com a mudança
// no backlog (supabase/migrations/20261207120000_xp.sql).
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** O XP total de quem entrou antes e depois de uma mudança no backlog, para o aviso. */
export type MudancaDeXp = { antes: number; depois: number };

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
 * Grava uma mudança no backlog e mede o XP antes e depois dela. Sem as duas medidas, a
 * mudança vale do mesmo jeito, só sem o aviso de XP.
 */
export async function gravarMedindoOXp(
  supabase: Cliente,
  gravar: () => Promise<boolean>,
): Promise<{ gravou: boolean; xp?: MudancaDeXp }> {
  const antes = await xpTotal(supabase);
  const gravou = await gravar();
  if (!gravou || antes === null) return { gravou };
  const depois = await xpTotal(supabase);
  return depois === null ? { gravou } : { gravou, xp: { antes, depois } };
}
