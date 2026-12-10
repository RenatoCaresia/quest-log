// As conquistas no banco (QL-06). Só roda no servidor, com a sessão dos cookies: o banco
// mostra a cada pessoa só as próprias. Quem desbloqueia é o próprio banco, num gatilho, junto
// com a mudança no backlog (supabase/migrations/20261210120000_conquistas.sql).
import { CONQUISTAS, type Conquista, type Historico } from "@/domain/conquistas/conquistas";
import { questsDeQuemEntrou } from "@/lib/quests/servidor";
import type { criarClienteDoServidor } from "@/lib/supabase/servidor";

type Cliente = Awaited<ReturnType<typeof criarClienteDoServidor>>;

/** As conquistas de quem entrou, com o instante de cada uma. null se o banco não respondeu. */
export async function conquistasDesbloqueadas(supabase: Cliente): Promise<Map<Conquista, string> | null> {
  const { data, error } = await supabase.from("conquistas").select("conquista, desbloqueada_em");
  if (error) {
    console.error("[Conquistas] não deu para ler as conquistas", { codigo: error.code });
    return null;
  }
  const conhecidas = new Set<string>(CONQUISTAS);
  return new Map(
    (data ?? [])
      .filter((linha) => conhecidas.has(linha.conquista))
      .map((linha) => [linha.conquista as Conquista, String(linha.desbloqueada_em)]),
  );
}

/**
 * O que conta para as conquistas, do backlog de quem entrou: a mídia, o status com a data e a
 * data da nota de cada item, e quando cada side quest foi completada (QL-07). null se o banco
 * não respondeu.
 */
export async function historicoDeQuemEntrou(supabase: Cliente): Promise<Historico | null> {
  const [{ data, error }, quests] = await Promise.all([
    supabase.from("itens_do_backlog").select("midia, status, status_desde, avaliado_em"),
    questsDeQuemEntrou(supabase, new Date()),
  ]);
  if (error) {
    console.error("[Conquistas] não deu para ler o backlog", { codigo: error.code });
    return null;
  }
  if (quests === null) return null;
  return {
    itens: (data ?? []).map((item) => ({
      midia: item.midia,
      status: item.status,
      statusDesde: String(item.status_desde),
      avaliadoEm: item.avaliado_em === null ? null : String(item.avaliado_em),
    })),
    sideQuestsCompletadasEm: quests.flatMap((quest) => (quest.andamento.estado === "completada" && quest.andamento.completadaEm ? [quest.andamento.completadaEm] : [])),
  };
}

/**
 * As retroativas que ainda esperam o aviso do Início. Se o banco não respondeu, nenhuma: o aviso
 * fica para a próxima visita.
 */
export async function retroativasParaAvisar(supabase: Cliente): Promise<Conquista[]> {
  const { data, error } = await supabase.from("conquistas").select("conquista").eq("retroativa", true).eq("retroativa_vista", false);
  if (error) {
    console.error("[Conquistas] não deu para ler as retroativas", { codigo: error.code });
    return [];
  }
  const conhecidas = new Set<string>(CONQUISTAS);
  return (data ?? []).map((linha) => linha.conquista).filter((conquista): conquista is Conquista => conhecidas.has(conquista));
}
