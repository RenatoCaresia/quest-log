"use server";

import { redirect } from "next/navigation";
import { CHAVE_DE_QUEM_PULOU } from "@/lib/conta/primeiro-acesso";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";

export type EstadoDoPular = { erro?: string };

/** O "Agora não" (S2-01): marca a conta e leva ao Início, que não desvia mais para cá. */
export async function pularPrimeiroAcesso(_anterior: EstadoDoPular): Promise<EstadoDoPular> {
  const supabase = await criarClienteDoServidor();
  // O updateUser junta a chave aos dados que já existem; não apaga os outros.
  const { error } = await supabase.auth.updateUser({ data: { [CHAVE_DE_QUEM_PULOU]: true } });
  if (error) {
    // Sem a marca, o Início mandaria a pessoa de volta para cá: melhor avisar aqui mesmo.
    registrarErroDoSupabase("ao pular o primeiro acesso", error);
    return { erro: "Não deu para pular agora. Tente de novo em alguns minutos." };
  }
  return redirect("/inicio");
}
