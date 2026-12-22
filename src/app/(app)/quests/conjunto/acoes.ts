"use server";

import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { Painel, Pedido } from "./tipos";

export async function executarGrupo(pedido?: Pedido): Promise<Painel | null> {
  const cliente = await criarClienteDoServidor();
  let id: string | undefined;
  if (pedido) {
    const gravar = await cliente.rpc("quests_em_conjunto", { pedido });
    if (gravar.error || !gravar.data) return null;
    id = gravar.data.id;
  }
  const { data, error } = await cliente.rpc("quests_em_conjunto", { pedido: {} });
  return error || !data ? null : { ...data, id };
}
