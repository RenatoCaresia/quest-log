// O que o banco devolve de cada gravação na ficha (QL-06, "O XP é só o desta ação"): a função
// mudar_item grava e conta, na mesma transação, o que aquela gravação deu.
import type { Raridade } from "@/domain/conquistas/descobertas";
import type { ConquistaDeAgora } from "@/lib/conquistas/tela";
import type { Midia } from "@/lib/busca/resultado";

export type ResultadoDaAcao = {
  antes: number;
  depois: number;
  /** Cada parcela do XP, com o motivo e de onde ela veio: o id do item, da quest, da meta ou da descoberta. */
  eventos: { motivo: string; xp: number; origem: string }[];
  /** As conquistas, na ordem em que entraram: a que vale mais vem primeiro. */
  descobertas: { id: string; nome: string; frase: string; raridade: Raridade; xp: number; obras: { id: string; midia: Midia; titulo: string }[] }[];
};

export type ResultadoLido = {
  antes: number;
  depois: number;
  /** O XP de cada quest e de cada meta que a ação completou, pelo id dela. */
  quests: Map<string, number>;
  metas: Map<string, number>;
  descobertas: ConquistaDeAgora[];
};

export function lerResultado({ antes, depois }: ResultadoDaAcao): ResultadoLido {
  return { antes, depois, quests: new Map(), metas: new Map(), descobertas: [] };
}
