// A conta no banco: o fuso (QL-06) e o cartão de identidade (QL-13). Só roda no servidor, com a sessão dos
// cookies; o banco deixa cada pessoa ler e gravar só a própria conta.
import { cache } from "react";
import { ehAvatar } from "@/domain/conta/avatar";
import type { Cartao } from "@/domain/conta/cartao";
import { inicialDaConta } from "@/domain/conta/nome";
import { fundoDaConta, molduraDaConta } from "@/domain/conta/vestir";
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

/** A conta de quem entrou: o cartão, o fuso e a inicial do e-mail, para quem não pôs um nome. */
export type Conta = { cartao: Cartao | null; fuso: string; inicialDoEmail: string };

/**
 * A conta de quem entrou. Uma leitura só por pedido, para a barra e o Perfil. Se o banco não respondeu, o
 * cartão vem null: mostrar um vazio deixaria a pessoa salvar por cima do que ela tem.
 */
export const contaDeQuemEntrou = cache(async (): Promise<Conta> => {
  const supabase = await criarClienteDoServidor();
  const [{ data: quem }, { data, error }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("contas").select("fuso, nome, usuario, biografia, avatar, fundo, moldura").maybeSingle(),
  ]);
  if (error) console.error("[Conta] não deu para ler o cartão", { codigo: error.code });
  const texto = (valor: unknown) => (typeof valor === "string" ? valor : null);
  return {
    cartao: error
      ? null
      : {
          nome: texto(data?.nome),
          usuario: texto(data?.usuario),
          biografia: texto(data?.biografia),
          avatar: ehAvatar(data?.avatar) ? data.avatar : null,
          fundo: fundoDaConta(data?.fundo),
          moldura: molduraDaConta(data?.moldura),
        },
    fuso: texto(data?.fuso) ?? FUSO_PADRAO,
    inicialDoEmail: inicialDaConta({ nome: null, email: texto(quem?.claims.email) ?? "" }),
  };
});

/** Guarda o cartão inteiro. "em-uso" quando o nome de usuário é de outra pessoa: só o banco sabe. */
export async function gravarCartao(supabase: Cliente, cartao: Cartao): Promise<"salvo" | "em-uso" | "erro"> {
  const { error } = await supabase.from("contas").upsert(cartao, { onConflict: "usuario_id" });
  if (!error) return "salvo";
  // 23505: já existe. A única coluna do cartão que não se repete é o nome de usuário.
  if (error.code === "23505") return "em-uso";
  console.error("[Conta] não deu para gravar o cartão", { codigo: error.code });
  return "erro";
}
