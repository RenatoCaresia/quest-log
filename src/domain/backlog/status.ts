// Os status de um item do backlog (docs/regras-do-jogo.md, "Status de um item").
import type { Midia } from "@/lib/busca/resultado";

/** Os cinco status, como o banco guarda (supabase/migrations/…_itens_do_backlog.sql), na ordem da tabela. */
export const STATUS = ["quero", "em_andamento", "pausado", "concluido", "abandonado"] as const;
export type StatusDoItem = (typeof STATUS)[number];

/** O nome do status na tela. Em andamento aparece com o nome da mídia: Lendo, Assistindo ou Jogando. */
export function nomeDoStatus(status: StatusDoItem, midia: Midia): string {
  if (status === "em_andamento") return EM_ANDAMENTO[midia];
  return NOMES[status];
}

const NOMES: Record<Exclude<StatusDoItem, "em_andamento">, string> = {
  quero: "Quero",
  pausado: "Pausado",
  concluido: "Concluído",
  abandonado: "Abandonado",
};

const EM_ANDAMENTO: Record<Midia, string> = {
  filme: "Assistindo",
  serie: "Assistindo",
  jogo: "Jogando",
  livro: "Lendo",
};

/** Se o item pode ir de um status para outro (tabela de docs/regras-do-jogo.md, decidida em 01/12/2026). */
export function podeMudarDeStatus(de: StatusDoItem, para: StatusDoItem): boolean {
  if (de === para) return false;
  // Sair de Concluído só desmarcando a conclusão, e o item volta para Em andamento.
  if (de === "concluido") return para === "em_andamento";
  // Pausado só vem de Em andamento: não dá para pausar o que não começou.
  if (para === "pausado") return de === "em_andamento";
  return true;
}

/** Para onde o item pode ir, na ordem em que a página do item mostra. */
export function statusPossiveis(de: StatusDoItem): StatusDoItem[] {
  return STATUS.filter((para) => podeMudarDeStatus(de, para));
}

/** O nome de cada opção na lista de status da página do item. */
export function rotuloDaMudanca(de: StatusDoItem, para: StatusDoItem, midia: Midia): string {
  // Sair de Concluído é desmarcar a conclusão: o item volta para Em andamento.
  if (de === "concluido") return "Desmarcar conclusão";
  return nomeDoStatus(para, midia);
}

/**
 * Se um título pode entrar no backlog já com este status (QL-03, decidido em 17/12/2026). O valor
 * vem da tela por uma ação pública, e pode ser qualquer coisa.
 */
export function podeEntrarComo(status: unknown): status is StatusDoItem {
  return status === "quero" || statusPossiveis("quero").some((possivel) => possivel === status);
}
