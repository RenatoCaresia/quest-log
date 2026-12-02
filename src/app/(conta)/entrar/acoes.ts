"use server";

import { redirect } from "next/navigation";
import { resultadoDoLogin } from "@/lib/conta/login";
import { destinoDepoisDeEntrar } from "@/lib/conta/rotas";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";

export type EstadoDoLogin = {
  email: string;
  erroDoEmail?: string;
  erroDaSenha?: string;
  naoConfirmado?: boolean;
  erro?: string;
};

export async function entrar(_anterior: EstadoDoLogin, formulario: FormData): Promise<EstadoDoLogin> {
  const email = String(formulario.get("email") ?? "").trim();
  const senha = String(formulario.get("senha") ?? "");

  if (!email || !senha) {
    return {
      email,
      erroDoEmail: email ? undefined : "Digite seu e-mail.",
      erroDaSenha: senha ? undefined : "Digite sua senha.",
    };
  }

  const supabase = await criarClienteDoServidor();
  const resposta = await supabase.auth.signInWithPassword({ email, password: senha });

  switch (resultadoDoLogin(resposta)) {
    case "entrou":
      // A sessão já está nos cookies; daqui em diante o proxy a renova sozinho.
      // Volta para a página que a pessoa tentou abrir antes de entrar (S1-02).
      return redirect(destinoDepoisDeEntrar(String(formulario.get("proximo") ?? "") || null));
    case "email-ou-senha-incorretos":
      return { email, erro: "E-mail ou senha incorretos." };
    case "email-nao-confirmado":
      return { email, naoConfirmado: true };
    case "erro":
      registrarErroDoSupabase("ao entrar", resposta.error);
      return { email, erro: "Não foi possível entrar agora. Tente de novo em alguns minutos." };
  }
}
