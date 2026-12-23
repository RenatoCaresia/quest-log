"use server";

import { redirect } from "next/navigation";
import { ehAvatar } from "@/domain/conta/avatar";
import { usuarioParaGuardar } from "@/domain/conta/usuario";
import { conviteDaConta } from "@/lib/conta/convite-inicial";
import { CHAVE_DE_QUEM_PULOU } from "@/lib/conta/primeiro-acesso";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";

export type EstadoDoPular = { erro?: string };

export async function guardarIdentidade(nome: string, avatar: string): Promise<EstadoDoPular> {
  if (typeof nome !== "string" || !ehAvatar(avatar)) return { erro: "Confira o nome e o avatar." };
  const resultado = usuarioParaGuardar(nome.trim().replace(/^@/, ""));
  if (resultado === "reservado") return { erro: "Este nome é reservado. Tente outro." };
  if (resultado === "formato" || !resultado.usuario) return { erro: "Use de 3 a 20 letras sem acento, números ou _." };

  const supabase = await criarClienteDoServidor();
  // Só os campos deste formulário. Não substituir uma foto ou um @ escolhido em outra aba.
  const { data: atual, error: falha } = await supabase.from("contas").select("usuario, avatar").maybeSingle();
  const erro = "Não foi possível guardar sua identidade. Tente de novo.";
  if (falha) return { erro };
  if (atual?.usuario || atual?.avatar === "imagem") return { erro: "Seu cartão mudou. Recarregue para ver a versão atual." };
  const { error } = await supabase.from("contas").upsert({ usuario: resultado.usuario, avatar }, { onConflict: "usuario_id" });
  if (error?.code === "23505") return { erro: "Esse nome já está em uso. Experimente outro." };
  if (error) return { erro };
  return {};
}

// A revisão do convite é a única saída além do Início. Nunca usamos uma URL vinda do navegador.
export async function terminarPrimeiroAcesso(pular: boolean, verConvite: boolean): Promise<EstadoDoPular> {
  const supabase = await criarClienteDoServidor();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { erro: "Entre de novo para continuar." };
  const convite = conviteDaConta(user.user_metadata.convite_inicial);
  const { error } = await supabase.auth.updateUser({ data: {
    ...(pular ? { [CHAVE_DE_QUEM_PULOU]: true } : {}),
    ...(convite ? { convite_inicial: null } : {}),
  } });
  if (error) {
    registrarErroDoSupabase("ao terminar o primeiro acesso", error);
    return { erro: "Não deu para continuar agora. Tente de novo em alguns minutos." };
  }
  redirect(verConvite && convite ? convite : "/inicio");
}
