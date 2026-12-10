// As conquistas no banco (QL-06). Só roda no servidor, com a sessão dos cookies: o banco
// mostra a cada pessoa só as próprias. Quem desbloqueia é o próprio banco, num gatilho, junto
// com a mudança no backlog (supabase/migrations/20261210120000_conquistas.sql).
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";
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
