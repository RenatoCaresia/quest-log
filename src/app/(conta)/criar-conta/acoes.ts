"use server";

import { headers } from "next/headers";
import { senhaValida, TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { resultadoDoCadastro } from "@/lib/conta/cadastro";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

export type EstadoDoCadastro =
  | {
      etapa: "formulario";
      email: string;
      erroDoEmail?: string;
      erroDaSenha?: string;
      jaTemConta?: boolean;
      erro?: string;
    }
  | { etapa: "confirme-o-email"; email: string };

export type EstadoDoReenvio = { mensagem?: string; erro?: string };

/** Para onde o link do e-mail volta: o mesmo endereço em que a pessoa está (local, prévia ou produção). */
async function enderecoDeConfirmacao() {
  const cabecalhos = await headers();
  const origem = cabecalhos.get("origin") ?? `https://${cabecalhos.get("host")}`;
  return `${origem}/auth/confirmar`;
}

export async function criarConta(
  _anterior: EstadoDoCadastro,
  formulario: FormData,
): Promise<EstadoDoCadastro> {
  const email = String(formulario.get("email") ?? "").trim();
  const senha = String(formulario.get("senha") ?? "");

  // A regra também vale no Supabase; conferir aqui evita uma ida ao servidor à toa.
  const erroDoEmail = email ? undefined : "Digite seu e-mail.";
  const erroDaSenha = senhaValida(senha)
    ? undefined
    : `A senha precisa ter pelo menos ${TAMANHO_MINIMO_DA_SENHA} caracteres.`;
  if (erroDoEmail || erroDaSenha) return { etapa: "formulario", email, erroDoEmail, erroDaSenha };

  const supabase = await criarClienteDoServidor();
  const resposta = await supabase.auth.signUp({
    email,
    password: senha,
    options: { emailRedirectTo: await enderecoDeConfirmacao() },
  });

  switch (resultadoDoCadastro(resposta)) {
    case "confirme-o-email":
      return { etapa: "confirme-o-email", email };
    case "email-ja-tem-conta":
      return { etapa: "formulario", email, jaTemConta: true };
    case "erro":
      return {
        etapa: "formulario",
        email,
        erro: "Não foi possível criar a conta agora. Tente de novo em alguns minutos.",
      };
  }
}

export async function reenviarConfirmacao(
  _anterior: EstadoDoReenvio,
  formulario: FormData,
): Promise<EstadoDoReenvio> {
  const email = String(formulario.get("email") ?? "").trim();
  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: { emailRedirectTo: await enderecoDeConfirmacao() },
  });
  if (error) return { erro: "Não deu para reenviar agora. Espere um minuto e tente de novo." };
  return { mensagem: "Enviamos de novo. Confira sua caixa de entrada." };
}
