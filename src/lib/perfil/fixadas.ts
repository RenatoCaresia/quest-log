// As conquistas fixadas no Perfil, no banco (QL-13). Só roda no servidor, com a sessão dos cookies: o banco mostra
// a cada pessoa só as próprias, e grava a lista inteira de uma vez pela função guardar_fixadas, que recusa uma
// quarta, a mesma duas vezes e uma que a pessoa não descobriu.
import type { Cliente } from "@/lib/quests/servidor";

/** Os ids das descobertas fixadas por quem entrou, na ordem. null se o banco não respondeu. */
export async function fixadasDeQuemEntrou(supabase: Cliente): Promise<string[] | null> {
  const { data, error } = await supabase.from("conquistas_fixadas").select("descoberta_id").order("lugar");
  if (error) {
    console.error("[Perfil] não deu para ler as fixadas", { codigo: error.code });
    return null;
  }
  return data.map((linha) => String(linha.descoberta_id));
}

/** Troca as fixadas de quem entrou pela lista dada, na ordem. */
export async function gravarFixadas(supabase: Cliente, ids: string[]): Promise<"salvo" | "erro"> {
  const { error } = await supabase.rpc("guardar_fixadas", { descobertas: ids });
  if (error) {
    console.error("[Perfil] não deu para guardar as fixadas", { codigo: error.code });
    return "erro";
  }
  return "salvo";
}
