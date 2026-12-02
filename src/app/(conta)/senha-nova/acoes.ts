"use server";

import { redirect } from "next/navigation";
import { senhaValida, TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { resultadoDaSenhaNova } from "@/lib/conta/senha-nova";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";

export type EstadoDaSenhaNova = { erroDaSenha?: string; erro?: boolean };

export async function salvarSenhaNova(
  _anterior: EstadoDaSenhaNova,
  formulario: FormData,
): Promise<EstadoDaSenhaNova> {
  const senha = String(formulario.get("senha") ?? "");
  if (!senhaValida(senha)) {
    return { erroDaSenha: `A senha precisa ter pelo menos ${TAMANHO_MINIMO_DA_SENHA} caracteres.` };
  }

  // Quem chega aqui pelo link do e-mail já está logado: /auth/recuperar abriu a sessão.
  const supabase = await criarClienteDoServidor();
  const resposta = await supabase.auth.updateUser({ password: senha });

  switch (resultadoDaSenhaNova(resposta)) {
    case "salva":
      return redirect("/inicio");
    case "igual-a-atual":
      return { erroDaSenha: "A senha nova precisa ser diferente da atual." };
    case "erro":
      registrarErroDoSupabase("ao salvar a senha nova", resposta.error);
      return { erro: true };
  }
}
