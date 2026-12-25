"use server";

import { senhaValida, TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { chaveDoConvite, obraDaConta } from "@/lib/conta/convite-inicial";
import { resultadoDoCadastro } from "@/lib/conta/cadastro";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";
import { enderecoDeVolta } from "../endereco-de-volta";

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
  // O retorno do e-mail é fixo. O destino deve acompanhar só a conta que está
  // sendo criada, mesmo na confirmação em outro dispositivo.
  const proximo = formulario.get("proximo");
  const convite = chaveDoConvite(proximo);
  const obra = obraDaConta(proximo);
  const resposta = await supabase.auth.signUp({
    email,
    password: senha,
    options: {
      emailRedirectTo: await enderecoDeVolta("/auth/confirmar"),
      ...(convite ? { data: { convite_inicial: convite } } : {}),
      ...(obra ? { data: { obra_inicial: obra } } : {}),
    },
  });

  switch (resultadoDoCadastro(resposta)) {
    case "confirme-o-email":
      return { etapa: "confirme-o-email", email };
    case "email-ja-tem-conta":
      return { etapa: "formulario", email, jaTemConta: true };
    case "erro":
      registrarErroDoSupabase("ao criar conta", resposta.error);
      return {
        etapa: "formulario",
        email,
        erro: "Não foi possível criar a conta agora. Tente de novo em alguns minutos.",
      };
  }
}
