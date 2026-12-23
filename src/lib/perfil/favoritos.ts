// Os seis favoritos do Perfil no banco (QL-13). Só roda no servidor, com a sessão dos cookies: o banco mostra
// a cada pessoa só os próprios favoritos e as próprias obras, e grava a lista inteira de uma vez pela função
// guardar_favoritos, que recusa sete, a mesma obra duas vezes e uma obra de outra pessoa.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";
import type { Cliente } from "@/lib/quests/servidor";

/** Uma obra como a prateleira e a janela de escolher mostram. */
export type ObraDoPerfil = {
  id: string;
  /** O endereço da ficha: `/backlog/<idNaFonte>`. */
  idNaFonte: string;
  titulo: string;
  midia: Midia;
  capa: string | null;
  status: StatusDoItem;
  coracao: boolean;
};

/** Os favoritos, na ordem, e as obras que dá para escolher. */
export type FavoritosDeQuemEntrou = { favoritos: ObraDoPerfil[]; obras: ObraDoPerfil[] };

type LinhaDaObra = { id: string; id_na_fonte: string; titulo: string; midia: Midia; capa: string | null; status: StatusDoItem; favorito: boolean };

const daLinha = ({ favorito, id_na_fonte, ...obra }: LinhaDaObra): ObraDoPerfil => ({ ...obra, idNaFonte: id_na_fonte, coracao: favorito });

/**
 * Os favoritos de quem entrou, na ordem, e as obras com o coração ou concluídas, da mudança mais recente para a
 * mais antiga. Um favorito que perdeu o coração e a conclusão continua na prateleira. null se o banco não respondeu.
 */
export async function favoritosDeQuemEntrou(supabase: Cliente): Promise<FavoritosDeQuemEntrou | null> {
  const lugares = await supabase.from("favoritos_do_perfil").select("item_id").order("lugar");
  if (lugares.error) {
    console.error("[Perfil] não deu para ler os favoritos", { codigo: lugares.error.code });
    return null;
  }
  const ids = lugares.data.map((lugar) => lugar.item_id as string);
  const filtro = ["favorito.eq.true", "status.eq.concluido", ...(ids.length ? [`id.in.(${ids.join(",")})`] : [])].join(",");
  const linhas = await supabase
    .from("itens_do_backlog")
    .select("id, id_na_fonte, titulo, midia, capa, status, favorito")
    .or(filtro)
    .order("status_desde", { ascending: false })
    .order("titulo");
  if (linhas.error) {
    console.error("[Perfil] não deu para ler as obras dos favoritos", { codigo: linhas.error.code });
    return null;
  }
  const obras = (linhas.data as LinhaDaObra[]).map(daLinha);
  const porId = new Map(obras.map((obra) => [obra.id, obra]));
  return { favoritos: ids.flatMap((id) => porId.get(id) ?? []), obras };
}

/** Se algum amigo vê os favoritos de quem entrou (23/12/2026). Sem resposta, não: o Perfil só deixa de avisar. */
export async function amigosVeemOsFavoritos(supabase: Cliente): Promise<boolean> {
  const { data, error } = await supabase.rpc("inicio_social", { pedido: { tipo: "vitrine" } });
  if (error) console.error("[Perfil] não deu para saber se os amigos veem os favoritos", { codigo: error.code });
  return !error && data === true;
}

/** Troca os favoritos de quem entrou pela lista dada, na ordem. */
export async function gravarFavoritos(supabase: Cliente, ids: string[]): Promise<"salvo" | "erro"> {
  const { error } = await supabase.rpc("guardar_favoritos", { obras: ids });
  if (error) {
    console.error("[Perfil] não deu para guardar os favoritos", { codigo: error.code });
    return "erro";
  }
  return "salvo";
}
