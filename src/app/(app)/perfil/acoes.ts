"use server";

import { revalidatePath } from "next/cache";
import { cartaoParaGuardar, type Rascunho } from "@/domain/conta/cartao";
import { gravarCartao } from "@/lib/conta/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { ERRO_DO_CARTAO, errosDoCartao, USUARIO_EM_USO, type ErrosDoCartao } from "./mensagens";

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
