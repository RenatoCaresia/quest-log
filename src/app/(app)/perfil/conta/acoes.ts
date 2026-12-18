"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { enderecoDeVolta } from "@/app/(conta)/endereco-de-volta";
import { ehAvatar, type Avatar } from "@/domain/conta/avatar";
import { problemaDoEmailNovo } from "@/domain/conta/email";
import { confirmouAExclusao } from "@/domain/conta/exclusao";
import { nomeParaGuardar } from "@/domain/conta/nome";
import { senhaValida, TAMANHO_MINIMO_DA_SENHA } from "@/domain/conta/senha";
import { resultadoDaSenhaNova } from "@/lib/conta/senha-nova";
import { gravarApresentacao } from "@/lib/conta/servidor";
import { resultadoDaTroca } from "@/lib/conta/trocar-email";
import { conferirASenha, esquecer } from "@/lib/supabase/conferir-senha";
import { registrarErroDoSupabase } from "@/lib/supabase/registrar-erro";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import {
  ERRO_DE_EXCLUIR,
  ERRO_DE_TROCAR_EMAIL,
  ERRO_DE_TROCAR_SENHA,
  ERRO_DO_AVATAR,
  ERRO_DO_NOME,
  NAO_DEU_PARA_CONFERIR,
  NOME_LONGO,
  SEM_SENHA,
  SENHA_ERRADA,
} from "./mensagens";

// Editar e excluir a conta (QL-12). O e-mail, a senha e a exclusão pedem a senha de agora, para um
// aparelho destravado não bastar; o nome e o avatar, não. Critérios em docs/features/ql-12-minha-conta.feature.

export type RespostaDoEmail = { pedida?: boolean; erroDoEmail?: string; erroDaSenha?: string; erro?: string };
export type RespostaDaSenha = { trocada?: boolean; erroDaSenha?: string; erroDaSenhaNova?: string; erro?: string };
export type RespostaDaExclusao = { excluida?: boolean; erroDaSenha?: string; erro?: string };

/** O que a página recebe ao salvar o nome: como ele ficou guardado, ou o aviso. */
export type RespostaDoNome = { nome: string | null; erroDoNome?: undefined } | { nome?: undefined; erroDoNome: string };

/** A sessão à parte de quem digitou a senha de agora, ou o aviso para a tela. */
async function pedirASenha(email: string, senha: string): Promise<{ cliente: SupabaseClient } | { cliente?: undefined; erroDaSenha?: string; erro?: string }> {
  if (!senha) return { erroDaSenha: SEM_SENHA };
  const conferida = await conferirASenha(email, senha);
  if (conferida.resultado === "confere") return { cliente: conferida.cliente };
  return conferida.resultado === "errada" ? { erroDaSenha: SENHA_ERRADA } : { erro: NAO_DEU_PARA_CONFERIR };
}

/** Quem entrou, perguntando ao Auth, e não ao token: o e-mail pode ter mudado há pouco. */
async function quemEntrou() {
  const supabase = await criarClienteDoServidor();
  const { data } = await supabase.auth.getUser();
  return { supabase, email: data.user?.email ?? null };
}

/** Pede a troca do e-mail. Ele só muda depois de abrir o link que chega no novo e no antigo. */
export async function trocarEmail(novo: string, senha: string): Promise<RespostaDoEmail> {
  const { supabase, email } = await quemEntrou();
  if (!email) return { erro: ERRO_DE_TROCAR_EMAIL };
  switch (problemaDoEmailNovo(novo, email)) {
    case "vazio":
      return { erroDoEmail: "Digite o e-mail novo." };
    case "invalido":
      return { erroDoEmail: "Esse e-mail não parece certo." };
    case "e-o-atual":
      return { erroDoEmail: "Esse já é o seu e-mail." };
  }
  const senhaPedida = await pedirASenha(email, senha);
  if (!senhaPedida.cliente) return senhaPedida;
  await esquecer(senhaPedida.cliente);

  const resposta = await supabase.auth.updateUser({ email: novo.trim() }, { emailRedirectTo: await enderecoDeVolta("/auth/trocar-email") });
  switch (resultadoDaTroca(resposta)) {
    case "pedida":
      revalidatePath("/perfil/conta");
      return { pedida: true };
    case "ja-tem-conta":
      return { erroDoEmail: "Esse e-mail já tem conta." };
    case "invalido":
      return { erroDoEmail: "Esse e-mail não parece certo." };
    case "muitos-pedidos":
      return { erro: "Muitos pedidos em pouco tempo. Espere um pouco e tente de novo." };
    case "erro":
      registrarErroDoSupabase("ao pedir a troca do e-mail", resposta.error);
      return { erro: ERRO_DE_TROCAR_EMAIL };
  }
}

/** Troca a senha. O Auth tira os outros aparelhos da conta e mantém este. */
export async function trocarSenha(deAgora: string, nova: string): Promise<RespostaDaSenha> {
  const { supabase, email } = await quemEntrou();
  if (!email) return { erro: ERRO_DE_TROCAR_SENHA };
  if (!senhaValida(nova)) return { erroDaSenhaNova: `A senha precisa ter pelo menos ${TAMANHO_MINIMO_DA_SENHA} caracteres.` };
  const senhaPedida = await pedirASenha(email, deAgora);
  if (!senhaPedida.cliente) return senhaPedida;
  await esquecer(senhaPedida.cliente);

  // A de agora vai junto para o Auth conferir também, quando o projeto do Supabase estiver pedindo.
  const resposta = await supabase.auth.updateUser({ password: nova, current_password: deAgora });
  switch (resultadoDaSenhaNova(resposta)) {
    case "salva":
      return { trocada: true };
    case "igual-a-atual":
      return { erroDaSenhaNova: "A senha nova precisa ser diferente da de agora." };
    case "erro":
      registrarErroDoSupabase("ao trocar a senha", resposta.error);
      return { erro: ERRO_DE_TROCAR_SENHA };
  }
}

/** Exclui a conta de quem entrou, e tudo o que é dela. Não tem volta. */
export async function excluirMinhaConta(confirmacao: string, senha: string): Promise<RespostaDaExclusao> {
  const { supabase, email } = await quemEntrou();
  if (!email || !confirmouAExclusao(confirmacao)) return { erro: ERRO_DE_EXCLUIR };
  const senhaPedida = await pedirASenha(email, senha);
  if (!senhaPedida.cliente) return senhaPedida;

  // Pela sessão à parte, que tem a prova da senha de agora: sem ela, o banco recusa.
  const { cliente } = senhaPedida;
  const { error } = await cliente.rpc("excluir_minha_conta");
  if (error) {
    console.error("[Conta] não deu para excluir", { codigo: error.code });
    await esquecer(cliente);
    return { erro: ERRO_DE_EXCLUIR };
  }
  // A conta já não existe: isto só limpa os cookies deste navegador.
  await supabase.auth.signOut({ scope: "local" });
  return { excluida: true };
}

/** Salva o nome, ou fica sem nome quando ele vem vazio. A barra e o Perfil mudam junto. */
export async function salvarNome(texto: string): Promise<RespostaDoNome> {
  const pronto = nomeParaGuardar(texto);
  if (pronto === "longo") return { erroDoNome: NOME_LONGO };
  if (!(await gravarApresentacao(await criarClienteDoServidor(), pronto))) return { erroDoNome: ERRO_DO_NOME };
  revalidatePath("/", "layout");
  return pronto;
}

/** Troca o avatar por um desenho do app, ou volta para a inicial com null. */
export async function escolherAvatar(avatar: Avatar | null): Promise<{ erro?: string }> {
  if (avatar !== null && !ehAvatar(avatar)) return { erro: ERRO_DO_AVATAR };
  if (!(await gravarApresentacao(await criarClienteDoServidor(), { avatar }))) return { erro: ERRO_DO_AVATAR };
  revalidatePath("/", "layout");
  return {};
}
