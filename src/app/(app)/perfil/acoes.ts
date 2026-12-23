"use server";

import { revalidatePath } from "next/cache";
import { cartaoParaGuardar, type Rascunho } from "@/domain/conta/cartao";
import { ehQuemVe, type QuemVe } from "@/domain/conta/fotos";
import { ehCaminhoDaConta, imagensParaApagar, type LugarDaImagem } from "@/domain/conta/imagem";
import { apagarImagens, lugarParaEnviar } from "@/lib/conta/imagens";
import { gravarCartao, imagensGuardadas } from "@/lib/conta/servidor";
import { gravarFavoritos } from "@/lib/perfil/favoritos";
import { gravarQuemVeAsFotos } from "@/lib/perfil/fotos";
import { gravarFixadas } from "@/lib/perfil/fixadas";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { ERRO_DAS_FIXADAS, ERRO_DO_CARTAO, ERRO_DOS_FAVORITOS, errosDoCartao, USUARIO_EM_USO, type ErrosDoCartao } from "./mensagens";

/** O que a janela recebe: salvou, ou o que impediu, em cada campo ou no cartão inteiro. */
export type RespostaDoCartao = { salvo: true } | { salvo?: undefined; erros?: ErrosDoCartao; erro?: string };

/**
 * Salva o cartão inteiro de uma vez (QL-13). A barra e o Perfil mudam junto. Uma imagem própria só entra se
 * estiver na pasta da conta, e as que saíram do cartão, trocadas ou apagadas, saem do balde depois.
 */
export async function salvarCartao(rascunho: Rascunho): Promise<RespostaDoCartao> {
  const { cartao, problemas } = cartaoParaGuardar(rascunho);
  if (problemas) return { erros: errosDoCartao(problemas) };
  const supabase = await criarClienteDoServidor();
  const [{ data: quem }, antes] = await Promise.all([supabase.auth.getClaims(), imagensGuardadas(supabase)]);
  const conta = quem?.claims.sub;
  const daConta = (imagem: { caminho: string } | null, lugar: LugarDaImagem) => !imagem || (!!conta && ehCaminhoDaConta(imagem.caminho, conta, lugar));
  if (!antes || !daConta(cartao.imagemDoAvatar, "avatar") || !daConta(cartao.imagemDoFundo, "fundo")) return { erro: ERRO_DO_CARTAO };
  switch (await gravarCartao(supabase, cartao)) {
    case "em-uso":
      return { erros: { usuario: USUARIO_EM_USO } };
    case "erro":
      return { erro: ERRO_DO_CARTAO };
    case "salvo":
      // Se o Storage não responder, a imagem antiga fica guardada sem aparecer em lugar nenhum; o cartão já mudou.
      await apagarImagens(supabase, imagensParaApagar(antes, cartao));
      revalidatePath("/", "layout");
      return { salvo: true };
  }
}

/**
 * Um lugar na pasta da conta para enviar a cópia de uma imagem nova, com uma licença que vale uma vez. O
 * servidor escolhe o caminho: a tela não diz de que conta ele é. null se não deu.
 */
export async function prepararEnvioDaImagem(lugar: LugarDaImagem): Promise<{ caminho: string; token: string } | null> {
  if (lugar !== "avatar" && lugar !== "fundo") return null;
  const supabase = await criarClienteDoServidor();
  const { data: quem } = await supabase.auth.getClaims();
  const conta = quem?.claims.sub;
  return conta ? lugarParaEnviar(supabase, conta, lugar) : null;
}

/**
 * Troca os favoritos do Perfil pela lista dada, na ordem (QL-13). A prateleira já mudou na tela; se o banco
 * recusar, ela volta a como estava. Nada mais no app mostra os favoritos, então não há o que refazer.
 */
export async function guardarFavoritos(ids: string[]): Promise<{ salvo: true } | { erro: string }> {
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) return { erro: ERRO_DOS_FAVORITOS };
  const resultado = await gravarFavoritos(await criarClienteDoServidor(), ids);
  return resultado === "salvo" ? { salvo: true } : { erro: ERRO_DOS_FAVORITOS };
}

/**
 * Troca as conquistas fixadas no Perfil pela lista dada, na ordem (QL-13). O banco recusa uma quarta, a mesma duas
 * vezes e uma que a pessoa não descobriu, sempre com o mesmo aviso, que não diz se ela existe.
 */
export async function guardarFixadas(ids: string[]): Promise<{ salvo: true } | { erro: string }> {
  if (!Array.isArray(ids) || !ids.every((id) => typeof id === "string")) return { erro: ERRO_DAS_FIXADAS };
  const resultado = await gravarFixadas(await criarClienteDoServidor(), ids);
  return resultado === "salvo" ? { salvo: true } : { erro: ERRO_DAS_FIXADAS };
}

/** Quem vê as fotos do cartão (QL-13): a resposta à pergunta do Perfil. A Privacidade, em Amigos, grava o mesmo. */
export async function escolherQuemVeAsFotos(quem: QuemVe): Promise<boolean> {
  if (!ehQuemVe(quem)) return false;
  const gravou = await gravarQuemVeAsFotos(await criarClienteDoServidor(), quem);
  if (gravou) revalidatePath("/perfil");
  return gravou;
}
