"use server";

import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";
import { enderecoDeVolta } from "./endereco-de-volta";

export type EstadoDoReenvio = { mensagem?: string; erro?: string };

export async function reenviarConfirmacao(
  _anterior: EstadoDoReenvio,
  formulario: FormData,
): Promise<EstadoDoReenvio> {
  const email = String(formulario.get("email") ?? "").trim();
  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: await enderecoDeVolta("/auth/confirmar") },
  });
  registrarErroDoSupabase("ao reenviar a confirmação", error);
  if (error) return { erro: "Não deu para reenviar agora. Espere um minuto e tente de novo." };
  return { mensagem: "Enviamos de novo. Confira sua caixa de entrada." };
}
