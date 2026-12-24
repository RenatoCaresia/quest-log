"use server";

import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * Marca itens de quem entrou como avisados, quando o aviso aparece na tela, ou como vistos, quando a parte deles
 * aparece em "Editar perfil" (QL-13, fatia 10). O banco só mexe nos da própria conta. Se não der, o aviso só volta
 * na próxima visita.
 */
export async function marcarItens(itens: string[], vistos: boolean): Promise<void> {
  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.rpc("marcar_itens", { itens, vistos });
  if (error) console.error("[Perfil] não deu para marcar os itens", { codigo: error.code });
}
