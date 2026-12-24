// Os itens do Perfil que a pessoa ganhou (QL-13, fatia 9). Só roda no servidor, com a sessão dos cookies; o banco dá
// os itens sozinho e deixa cada um ler só os seus.
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/**
 * O que já é da pessoa ("fundo:locadora"), quantas quests ela completou, para dizer quantas faltam, e os itens que
 * ela ainda não viu em "Editar perfil".
 */
export type ItensDoPerfil = { ganhos: string[]; quests: number; novos: string[] };

/** null se o banco não respondeu. */
export async function itensDeQuemEntrou(supabase: Cliente): Promise<ItensDoPerfil | null> {
  const [itens, quests] = await Promise.all([supabase.from("itens_ganhos").select("item, visto_em"), supabase.rpc("quests_completadas")]);
  const erro = itens.error ?? quests.error;
  if (erro) {
    console.error("[Perfil] não deu para ler os itens", { codigo: erro.code });
    return null;
  }
  const linhas = itens.data ?? [];
  return {
    ganhos: linhas.map((linha) => String(linha.item)),
    quests: Number(quests.data ?? 0),
    novos: linhas.filter((linha) => linha.visto_em === null).map((linha) => String(linha.item)),
  };
}

/**
 * Os itens de que a pessoa ainda não foi avisada (fatia 10): os de antes de os avisos existirem e os que chegaram sem
 * ela ver, como o de uma quest que um amigo completou. Se o banco não responder, ficam para a próxima visita.
 */
export async function itensSemAviso(supabase: Cliente): Promise<{ deAntes: string[]; novos: string[] }> {
  const { data, error } = await supabase.from("itens_ganhos").select("item, pelo_evento").is("avisado_em", null);
  if (error) console.error("[Perfil] não deu para ler os avisos dos itens", { codigo: error.code });
  const linhas = data ?? [];
  const chaves = (deAntes: boolean) => linhas.filter((linha) => (linha.pelo_evento === null) === deAntes).map((linha) => String(linha.item));
  return { deAntes: chaves(true), novos: chaves(false) };
}
