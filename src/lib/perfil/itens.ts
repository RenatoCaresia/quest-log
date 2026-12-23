// Os itens do Perfil que a pessoa ganhou (QL-13, fatia 9). Só roda no servidor, com a sessão dos cookies; o banco dá
// os itens sozinho e deixa cada um ler só os seus.
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** O que já é da pessoa ("fundo:locadora") e quantas quests ela completou, para dizer quantas faltam. */
export type ItensDoPerfil = { ganhos: string[]; quests: number };

/** null se o banco não respondeu. */
export async function itensDeQuemEntrou(supabase: Cliente): Promise<ItensDoPerfil | null> {
  const [itens, quests] = await Promise.all([supabase.from("itens_ganhos").select("item"), supabase.rpc("quests_completadas")]);
  const erro = itens.error ?? quests.error;
  if (erro) {
    console.error("[Perfil] não deu para ler os itens", { codigo: erro.code });
    return null;
  }
  return { ganhos: (itens.data ?? []).map((linha) => String(linha.item)), quests: Number(quests.data ?? 0) };
}
