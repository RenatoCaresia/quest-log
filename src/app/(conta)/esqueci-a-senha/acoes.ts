"use server";

import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";
import { enderecoDeVolta } from "../endereco-de-volta";

export type EstadoDoPedido = { etapa: "formulario" | "enviado"; email: string; erroDoEmail?: string; erro?: string };

export async function pedirLinkDeSenha(
  _anterior: EstadoDoPedido,
  formulario: FormData,
): Promise<EstadoDoPedido> {
  const email = String(formulario.get("email") ?? "").trim();
  if (!email) return { etapa: "formulario", email, erroDoEmail: "Digite seu e-mail." };

  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await enderecoDeVolta("/auth/recuperar"),
  });

  // O Supabase não diz se o e-mail tem conta, e a tela também não (wireframe W-01).
  // Só um erro de verdade, como e-mails demais seguidos, muda a resposta.
  if (error) {
    registrarErroDoSupabase("ao pedir o link de senha nova", error);
    return { etapa: "formulario", email, erro: "Não deu para enviar agora. Espere um minuto e tente de novo." };
  }
  return { etapa: "enviado", email };
}
