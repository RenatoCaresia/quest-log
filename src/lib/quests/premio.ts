import type { Relogio } from "@/domain/datas";
import type { Midia } from "@/lib/busca/resultado";

export const fatoDaQuest = (_: string, __: Date, ___: string): string => "";
export const fatoDaMeta = (_: { midia: Midia; terminaEm: string }, __: number, ___: Date, ____: string): string => "";
export const mesDaConclusao = (_: string, __: string): string => "";
export const criarASeguinte = (_: { midia: Midia; ano: number }, __: readonly { midia: Midia; ano: number }[], ___: Relogio): { texto: string; href: string } | null => ({ texto: "", href: "" });
