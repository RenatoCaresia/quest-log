// A conta no banco: o fuso (QL-06) e o cartão de identidade (QL-13). Só roda no servidor, com a sessão dos
// cookies; o banco deixa cada pessoa ler e gravar só a própria conta.
import { cache } from "react";
import { ehAvatar } from "@/domain/conta/avatar";
import type { Cartao } from "@/domain/conta/cartao";
import type { ImagemPropria } from "@/domain/conta/imagem";
import { inicialDaConta } from "@/domain/conta/nome";
import { fundoDaConta, molduraDaConta, tituloDaConta } from "@/domain/conta/vestir";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { FUSO_PADRAO } from "./fuso";
import { comOsEnderecos, imagemGuardada, type CartaoNaTela } from "./imagens";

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
export type Conta = { cartao: CartaoNaTela | null; fuso: string; inicialDoEmail: string };

/**
 * A conta de quem entrou. Uma leitura só por pedido, para a barra e o Perfil. Se o banco não respondeu, o
 * cartão vem null: mostrar um vazio deixaria a pessoa salvar por cima do que ela tem. As imagens próprias vêm
 * com um endereço que expira; sem ele, a imagem continua no cartão, para salvar não a apagar.
 */
export const contaDeQuemEntrou = cache(async (): Promise<Conta> => {
  const supabase = await criarClienteDoServidor();
  const [{ data: quem }, { data, error }] = await Promise.all([
    supabase.auth.getClaims(),
    supabase.from("contas").select("fuso, nome, usuario, biografia, avatar, fundo, moldura, titulo, imagem_do_avatar, imagem_do_fundo").maybeSingle(),
  ]);
  if (error) console.error("[Conta] não deu para ler o cartão", { codigo: error.code });
  const texto = (valor: unknown) => (typeof valor === "string" ? valor : null);
  const imagens = await comOsEnderecos(supabase, {
    imagemDoAvatar: imagemGuardada(data?.imagem_do_avatar),
    imagemDoFundo: imagemGuardada(data?.imagem_do_fundo),
  });
  return {
    cartao: error
      ? null
      : {
          nome: texto(data?.nome),
          usuario: texto(data?.usuario),
          biografia: texto(data?.biografia),
          avatar: ehAvatar(data?.avatar) ? data.avatar : data?.avatar === "imagem" && imagens.imagemDoAvatar ? "imagem" : null,
          fundo: data?.fundo === "imagem" && imagens.imagemDoFundo ? "imagem" : fundoDaConta(data?.fundo),
          moldura: molduraDaConta(data?.moldura),
          titulo: tituloDaConta(data?.titulo),
          ...imagens,
        },
    fuso: texto(data?.fuso) ?? FUSO_PADRAO,
    inicialDoEmail: inicialDaConta({ nome: null, email: texto(quem?.claims.email) ?? "" }),
  };
});

/** Guarda o cartão inteiro. "em-uso" quando o nome de usuário é de outra pessoa: só o banco sabe. */
export async function gravarCartao(supabase: Cliente, cartao: Cartao): Promise<"salvo" | "em-uso" | "erro"> {
  const { imagemDoAvatar, imagemDoFundo, ...resto } = cartao;
  const linha = { ...resto, imagem_do_avatar: imagemDoAvatar, imagem_do_fundo: imagemDoFundo };
  const { error } = await supabase.from("contas").upsert(linha, { onConflict: "usuario_id" });
  if (!error) return "salvo";
  // 23505: já existe. A única coluna do cartão que não se repete é o nome de usuário.
  if (error.code === "23505") return "em-uso";
  console.error("[Conta] não deu para gravar o cartão", { codigo: error.code });
  return "erro";
}

/** As imagens guardadas agora, para saber quais saem depois de salvar. null se o banco não respondeu. */
export async function imagensGuardadas(supabase: Cliente): Promise<{ imagemDoAvatar: ImagemPropria | null; imagemDoFundo: ImagemPropria | null } | null> {
  const { data, error } = await supabase.from("contas").select("imagem_do_avatar, imagem_do_fundo").maybeSingle();
  if (error) {
    console.error("[Conta] não deu para ler as imagens do cartão", { codigo: error.code });
    return null;
  }
  return { imagemDoAvatar: imagemGuardada(data?.imagem_do_avatar), imagemDoFundo: imagemGuardada(data?.imagem_do_fundo) };
}
