// A conta no banco: o fuso (QL-06), o nome e o avatar (QL-12). Só roda no servidor, com a sessão dos
// cookies; o banco deixa cada pessoa ler e gravar só a própria conta.
import { cache } from "react";
import { ehAvatar, type Avatar } from "@/domain/conta/avatar";
import { inicialDaConta } from "@/domain/conta/nome";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { FUSO_PADRAO } from "./fuso";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** O fuso guardado na conta de quem entrou; sem conta ainda, ou sem resposta, o de São Paulo. */
export async function fusoDaConta(supabase: Cliente): Promise<string> {
  const { data, error } = await supabase.from("contas").select("fuso").maybeSingle();
  if (error) console.error("[Conta] não deu para ler o fuso", { codigo: error.code });
  return typeof data?.fuso === "string" ? data.fuso : FUSO_PADRAO;
}

/**
 * Guarda o fuso na conta de quem entrou, só quando ele mudou. O passado não muda: cada
 * sessão guarda o dia em que foi registrada. false se o banco recusou.
 */
export async function gravarFusoDaConta(supabase: Cliente, fuso: string): Promise<boolean> {
  const { data, error } = await supabase.from("contas").select("fuso").maybeSingle();
  if (error) {
    console.error("[Conta] não deu para ler o fuso", { codigo: error.code });
    return false;
  }
  if (data?.fuso === fuso) return true;
  const { error: erroAoGravar } = await supabase.from("contas").upsert({ fuso }, { onConflict: "usuario_id" });
  if (erroAoGravar) {
    console.error("[Conta] não deu para gravar o fuso", { codigo: erroAoGravar.code });
    return false;
  }
  return true;
}

/** Como a pessoa aparece no app (QL-12): o nome e o avatar que ela escolheu, e a inicial. */
export type Apresentacao = { nome: string | null; avatar: Avatar | null; inicial: string };

/** A apresentação de quem entrou. Uma leitura só por pedido, para a barra e o Perfil. */
export const apresentacaoDeQuemEntrou = cache(async (): Promise<Apresentacao> => {
  const supabase = await criarClienteDoServidor();
  const [{ data: quem }, { data, error }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("contas").select("nome, avatar").maybeSingle(),
  ]);
  // Sem resposta, fica a inicial do e-mail: melhor que uma barra sem ninguém.
  if (error) console.error("[Conta] não deu para ler o nome e o avatar", { codigo: error.code });
  const email = typeof quem?.claims.email === "string" ? quem.claims.email : "";
  const nome = typeof data?.nome === "string" ? data.nome : null;
  return { nome, avatar: ehAvatar(data?.avatar) ? data.avatar : null, inicial: inicialDaConta({ nome, email }) };
});

/** Guarda o nome ou o avatar na conta de quem entrou. false se o banco recusou. */
export async function gravarApresentacao(supabase: Cliente, mudanca: { nome?: string | null; avatar?: Avatar | null }): Promise<boolean> {
  const { error } = await supabase.from("contas").upsert(mudanca, { onConflict: "usuario_id" });
  if (error) console.error("[Conta] não deu para gravar o nome ou o avatar", { codigo: error.code });
  return !error;
}
