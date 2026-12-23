import type { Midia } from "@/lib/busca/resultado";

export type Condicao = { como: "nivel"; nivel: number } | { como: "meta"; midia: Midia; minimo: number } | { como: "quests"; quantas: number };
export type Parte = "avatar" | "fundo" | "moldura" | "titulo";
export type ItemNaTela = { id: string; ganho: boolean; legenda: string };

export const ITENS_A_GANHAR: readonly { parte: Parte; id: string; condicao: Condicao }[] = [];

export function itensDaParte(_parte: Parte, _ganhos: readonly string[], _quests: number): ItemNaTela[] {
  return [];
}
