// As side quests no banco (QL-07). Só roda no servidor, com a sessão dos cookies: o banco mostra
// a cada pessoa só as próprias quests, itens e eventos de XP. Quem dá e estorna a recompensa é o
// próprio banco, num gatilho (supabase/migrations/20261210200000_side_quests.sql); a tela faz a
// mesma conta do andamento, pelas regras de src/domain/quests/side-quests.ts.
import { andamentoDaQuest, type ItemParaQuests } from "@/domain/quests/side-quests";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";
import { tituloDaQuest, type QuestCompletada, type QuestDeQuemEntrou } from "./tela";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** As side quests de quem entrou, com o andamento no instante dado. null se o banco não respondeu. */
export async function questsDeQuemEntrou(supabase: Cliente, agora: Date): Promise<QuestDeQuemEntrou[] | null> {
  const [quests, itens, conclusoes] = await Promise.all([
    supabase.from("side_quests").select("id, midia, quantidade, dias, criada_em, termina_em, desistida_em"),
    supabase.from("itens_do_backlog").select("id_na_fonte, midia, status"),
    // A primeira conclusão de cada item é o primeiro XP de conclusão dele: desmarcar e concluir
    // de novo, ou tirar e adicionar de novo, não mudam essa data.
    supabase.from("eventos_de_xp").select("id_na_fonte, criado_em").eq("motivo", "conclusao").gt("xp", 0),
  ]);
  const erro = quests.error ?? itens.error ?? conclusoes.error;
  if (erro) {
    console.error("[Quests] não deu para ler as side quests", { codigo: erro.code });
    return null;
  }
  const primeira = new Map<string, string>();
  for (const evento of conclusoes.data ?? []) {
    const em = String(evento.criado_em);
    const antes = primeira.get(evento.id_na_fonte);
    if (antes === undefined || Date.parse(em) < Date.parse(antes)) primeira.set(evento.id_na_fonte, em);
  }
  const paraQuests: ItemParaQuests[] = (itens.data ?? []).map((item) => ({
    midia: item.midia,
    status: item.status,
    primeiraConclusao: primeira.get(item.id_na_fonte) ?? null,
  }));
  return (quests.data ?? []).map((quest) => ({
    id: quest.id,
    midia: quest.midia,
    quantidade: quest.quantidade,
    dias: quest.dias,
    terminaEm: String(quest.termina_em),
    andamento: andamentoDaQuest(
      {
        midia: quest.midia,
        quantidade: quest.quantidade,
        criadaEm: String(quest.criada_em),
        terminaEm: String(quest.termina_em),
        desistidaEm: quest.desistida_em === null ? null : String(quest.desistida_em),
      },
      paraQuests,
      agora,
    ),
  }));
}

/** O XP que cada quest de quem entrou já deu, pelo id da quest. null se o banco não respondeu. */
export async function xpDasQuests(supabase: Cliente): Promise<Map<string, number> | null> {
  const { data, error } = await supabase.from("eventos_de_xp").select("id_na_fonte, xp").eq("motivo", "quest");
  if (error) {
    console.error("[Quests] não deu para ler o XP das quests", { codigo: error.code });
    return null;
  }
  const porQuest = new Map<string, number>();
  for (const evento of data ?? []) porQuest.set(evento.id_na_fonte, (porQuest.get(evento.id_na_fonte) ?? 0) + evento.xp);
  return porQuest;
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
  const ids = [...depois].filter(([id, xp]) => xp > 0 && (antes.get(id) ?? 0) <= 0).map(([id]) => id);
  if (ids.length === 0) return [];
  const { data, error } = await supabase.from("side_quests").select("id, midia, quantidade, dias, criada_em").in("id", ids).order("criada_em");
  if (error) {
    console.error("[Quests] não deu para ler as quests completadas", { codigo: error.code });
    return [];
  }
  return (data ?? []).map((quest) => ({ titulo: tituloDaQuest(quest), xp: depois.get(quest.id) ?? 0 }));
}
