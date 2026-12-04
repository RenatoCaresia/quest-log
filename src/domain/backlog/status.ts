// Os status de um item do backlog (docs/regras-do-jogo.md, "Status de um item").
import type { Midia } from "@/lib/busca/resultado";

/** Os cinco status, como o banco guarda (supabase/migrations/…_itens_do_backlog.sql). */
export type StatusDoItem = "quero" | "em_andamento" | "pausado" | "concluido" | "abandonado";

/** O nome do status na tela. Em andamento aparece com o nome da mídia: Lendo, Assistindo ou Jogando. */
export function nomeDoStatus(_status: StatusDoItem, _midia: Midia): string {
  return "";
}
