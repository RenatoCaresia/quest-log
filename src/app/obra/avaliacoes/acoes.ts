"use server";
import { revalidatePath } from "next/cache";
import { contaDeQuemEntrou } from "@/lib/conta/servidor";
import { cartaoPublico } from "@/lib/conta/visibilidade";
import { xpTotal } from "@/lib/progressao/servidor";
import { criarClienteDoServidor } from "@/lib/supabase/servidor";
import type { Acao, Consulta, Conversa, Mural, Visita } from "./tipos";

// Copiar apenas os parâmetros de leitura do mural. A exportação da conta tem outra entrada.
export async function ler({
  obra,
  pagina = 0,
  filtro = "Todas",
  perfil,
  conversa,
}: Consulta): Promise<Mural | Conversa | Visita | null> {
  if (typeof obra !== "string" || obra.length > 160 || !Number.isSafeInteger(pagina) || pagina < 0) return null;
  for (const id of [perfil, conversa])
    if (id !== undefined && (typeof id !== "string" || !/^[a-f0-9-]{36}$/i.test(id))) return null;
  const supabase = await criarClienteDoServidor();
  const { data, error } = await supabase.rpc("avaliacoes_ler", { pedido: { obra, pagina, filtro, perfil, conversa } });
  return error ? null : data;
}

/** O cartão de quem entrou como um visitante o vê, para a prévia antes de publicar. */
export async function meuCartaoPublico() {
  const supabase = await criarClienteDoServidor();
  const [{ cartao }, xp] = await Promise.all([contaDeQuemEntrou(), xpTotal(supabase)]);
  return cartao && xp !== null ? { cartao: cartaoPublico(cartao), xp } : null;
}

export async function agir(pedido: Acao): Promise<boolean> {
  const supabase = await criarClienteDoServidor();
  const { data, error } = await supabase.rpc("avaliacoes_agir", { pedido });
  const deuCerto = !error && !!data;
  // Minha conta lista o que a pessoa publicou: apagar e voltar não pode mostrar a lista antiga.
  if (deuCerto && ["publicar", "comentar", "editar", "excluir"].includes(pedido.tipo)) revalidatePath("/perfil/conta");
  return deuCerto;
}
