"use server";

import { redirect } from "next/navigation";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/** Encerra a sessão neste navegador e volta para a tela de entrar (QL-01). */
export async function sair() {
  const supabase = await criarClienteDoServidor();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/entrar");
}
