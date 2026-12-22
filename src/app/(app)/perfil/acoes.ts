"use server";

import { revalidatePath } from "next/cache";
import { cartaoParaGuardar, type Rascunho } from "@/domain/conta/cartao";
import { gravarCartao } from "@/lib/conta/servidor";
import { gravarFavoritos } from "@/lib/perfil/favoritos";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { ERRO_DO_CARTAO, ERRO_DOS_FAVORITOS, errosDoCartao, USUARIO_EM_USO, type ErrosDoCartao } from "./mensagens";

/** O que a janela recebe: salvou, ou o que impediu, em cada campo ou no cartão inteiro. */
export type RespostaDoCartao = { salvo: true } | { salvo?: undefined; erros?: ErrosDoCartao; erro?: string };

/** Salva o cartão inteiro de uma vez (QL-13). A barra e o Perfil mudam junto. */
export async function salvarCartao(rascunho: Rascunho): Promise<RespostaDoCartao> {
  const { cartao, problemas } = cartaoParaGuardar(rascunho);
  if (problemas) return { erros: errosDoCartao(problemas) };
  switch (await gravarCartao(await criarClienteDoServidor(), cartao)) {
    case "em-uso":
      return { erros: { usuario: USUARIO_EM_USO } };
    case "erro":
      return { erro: ERRO_DO_CARTAO };
    case "salvo":
      revalidatePath("/", "layout");
      return { salvo: true };
  }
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
