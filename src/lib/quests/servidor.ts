// As side quests no banco (QL-07). Só roda no servidor, com a sessão dos cookies: o banco mostra
// a cada pessoa só as próprias quests, itens e eventos de XP. Quem dá e estorna a recompensa é o
// próprio banco, num gatilho (supabase/migrations/20261210200000_side_quests.sql); a tela faz a
// mesma conta do andamento, pelas regras de src/domain/quests/side-quests.ts.
import { andamentoDaQuest, xpQueAQuestPerde, type ItemParaQuests, type SideQuest } from "@/domain/quests/side-quests";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { tituloDaQuest, type QuestCompletada, type QuestDeQuemEntrou } from "./tela";

export type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

export type ItemComId = ItemParaQuests & { idNaFonte: string };
type QuestDoBanco = { id: string; midia: QuestDeQuemEntrou["midia"]; quantidade: number; dias: number; terminaEm: string; quest: SideQuest };

/**
 * As quests e os itens de quem entrou, como as regras pedem. A primeira conclusão de cada item é
 * o primeiro XP de conclusão dele: desmarcar e concluir de novo, ou tirar e adicionar de novo,
 * não mudam essa data. null se o banco não respondeu.
 */
async function lerQuestsEItens(supabase: Cliente): Promise<{ quests: QuestDoBanco[]; itens: ItemComId[] } | null> {
  const [quests, itens] = await Promise.all([
    supabase.from("side_quests").select("id, midia, quantidade, dias, criada_em, termina_em, desistida_em").order("criada_em"),
    itensParaQuests(supabase),
  ]);
  if (quests.error || itens === null) {
    if (quests.error) console.error("[Quests] não deu para ler as side quests", { codigo: quests.error.code });
    return null;
  }
  return {
    quests: (quests.data ?? []).map((quest) => ({
      id: quest.id,
      midia: quest.midia,
      quantidade: quest.quantidade,
      dias: quest.dias,
      terminaEm: String(quest.termina_em),
      quest: {
        midia: quest.midia,
        quantidade: quest.quantidade,
        criadaEm: String(quest.criada_em),
        terminaEm: String(quest.termina_em),
        desistidaEm: quest.desistida_em === null ? null : String(quest.desistida_em),
      },
    })),
    itens,
  };
}

/**
 * Os itens de quem entrou, com a primeira conclusão de cada um: o primeiro XP de conclusão dele.
 * As side quests e as metas contam por ela. null se o banco não respondeu.
 */
export async function itensParaQuests(supabase: Cliente): Promise<ItemComId[] | null> {
  const [itens, conclusoes] = await Promise.all([
    supabase.from("itens_do_backlog").select("id_na_fonte, midia, status"),
    supabase.from("eventos_de_xp").select("id_na_fonte, criado_em").eq("motivo", "conclusao").gt("xp", 0),
  ]);
  const erro = itens.error ?? conclusoes.error;
  if (erro) {
    console.error("[Quests] não deu para ler os itens", { codigo: erro.code });
    return null;
  }
  const primeira = new Map<string, string>();
  for (const evento of conclusoes.data ?? []) {
    const em = String(evento.criado_em);
    const antes = primeira.get(evento.id_na_fonte);
    if (antes === undefined || Date.parse(em) < Date.parse(antes)) primeira.set(evento.id_na_fonte, em);
  }
  return (itens.data ?? []).map((item) => ({
    idNaFonte: item.id_na_fonte,
    midia: item.midia,
    status: item.status,
    primeiraConclusao: primeira.get(item.id_na_fonte) ?? null,
  }));
}

/** A soma do XP de cada recompensa de quem entrou, pelo id: das quests ou das metas. null se o banco não respondeu. */
export async function xpPorRecompensa(supabase: Cliente, motivo: "quest" | "meta"): Promise<Map<string, number> | null> {
  const { data, error } = await supabase.from("eventos_de_xp").select("id_na_fonte, xp").eq("motivo", motivo);
  if (error) {
    console.error("[Quests] não deu para ler o XP das recompensas", { motivo, codigo: error.code });
    return null;
  }
  const porId = new Map<string, number>();
  for (const evento of data ?? []) porId.set(evento.id_na_fonte, (porId.get(evento.id_na_fonte) ?? 0) + evento.xp);
  return porId;
}

/** Os ids que passaram a dar XP entre as duas medidas: as recompensas que a mudança completou. */
export function idsQueCompletaram(antes: ReadonlyMap<string, number>, depois: ReadonlyMap<string, number>): string[] {
  return [...depois].filter(([id, xp]) => xp > 0 && (antes.get(id) ?? 0) <= 0).map(([id]) => id);
}

/** As side quests de quem entrou, com o andamento no instante dado. null se o banco não respondeu. */
export async function questsDeQuemEntrou(supabase: Cliente, agora: Date): Promise<QuestDeQuemEntrou[] | null> {
  const lido = await lerQuestsEItens(supabase);
  if (lido === null) return null;
  return lido.quests.map(({ quest, ...resto }) => ({ ...resto, andamento: andamentoDaQuest(quest, lido.itens, agora) }));
}

/**
 * As quests que desmarcar a conclusão do item desfaria, com o XP que cada uma perde, para a
 * pergunta antes de desmarcar (decidido em 10/12/2026). Sem resposta do banco, nenhuma: a
 * pergunta fica só com o XP do item.
 */
export async function questsDesfeitasAoDesmarcar(supabase: Cliente, idNaFonte: string, agora: Date): Promise<QuestCompletada[]> {
  const lido = await lerQuestsEItens(supabase);
  if (lido === null) return [];
  const depois = lido.itens.map((item) => (item.idNaFonte === idNaFonte ? { ...item, status: "em_andamento" as const } : item));
  return lido.quests
    .map(({ quest, ...resto }) => ({ titulo: tituloDaQuest(resto), xp: xpQueAQuestPerde(quest, lido.itens, depois, agora) }))
    .filter((quest) => quest.xp > 0);
}

/** O XP que cada quest de quem entrou já deu, pelo id da quest. null se o banco não respondeu. */
export function xpDasQuests(supabase: Cliente): Promise<Map<string, number> | null> {
  return xpPorRecompensa(supabase, "quest");
}

/**
 * As quests que passaram a dar XP entre as duas medidas: as que a mudança completou. O banco
 * grava a recompensa ao completar e a estorna ao desfazer, então a quest completada é a que tem
 * XP agora e não tinha antes. Sem os títulos, o aviso fica sem as quests.
 */
export async function questsQueCompletaram(
  supabase: Cliente,
  antes: ReadonlyMap<string, number>,
  depois: ReadonlyMap<string, number>,
): Promise<QuestCompletada[]> {
  const ids = idsQueCompletaram(antes, depois);
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from("side_quests").select("id, midia, quantidade, dias, criada_em").in("id", ids).order("criada_em");
  if (error) {
    console.error("[Quests] não deu para ler as quests completadas", { codigo: error.code });
    return [];
  }
  return (data ?? []).map((quest) => ({ titulo: tituloDaQuest(quest), xp: depois.get(quest.id) ?? 0 }));
}
