"use server";

// As Server Actions das conquistas (QL-06). Cada uma é um endpoint público do app: a sessão vem
// dos cookies, e o banco só mexe no que é da própria pessoa.
import { criarClienteDoServidor } from "@/lib/supabase/servidor";

/**
 * Marca como vistas as retroativas de quem entrou: o Início chama quando o aviso aparece. Se
 * falhar, o aviso só aparece de novo na próxima visita.
 */
export async function verAsRetroativas(): Promise<void> {
  const supabase = await criarClienteDoServidor();
  const { error } = await supabase.rpc("ver_as_retroativas");
  if (error) console.error("[Conquistas] não deu para marcar as retroativas como vistas", { codigo: error.code });
}
