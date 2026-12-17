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
  descobertas: { id: string; nome: string; frase: string; raridade: Raridade; xp: number; obras: { id: string; midia: Midia; titulo: string; temporada?: number }[] }[];
};

export type ResultadoLido = {
  antes: number;
  depois: number;
  /** O XP de cada quest e de cada meta que a ação completou, pelo id dela. */
  quests: Map<string, number>;
  metas: Map<string, number>;
  descobertas: ConquistaDeAgora[];
};

/** Separa o resultado por recompensa. O id das obras fica no servidor: a tela só mostra o título e a mídia. */
export function lerResultado({ antes, depois, eventos, descobertas }: ResultadoDaAcao): ResultadoLido {
  return {
    antes,
    depois,
    quests: completadas(eventos, "quest"),
    metas: completadas(eventos, "meta"),
    descobertas: descobertas.map(({ obras, ...descoberta }) => ({ ...descoberta, obras: obras.map(({ midia, titulo }) => ({ midia, titulo })) })),
  };
}

/** As recompensas de um motivo que ficaram com XP depois da ação. O estorno de uma desfeita não conta. */
function completadas(eventos: ResultadoDaAcao["eventos"], motivo: "quest" | "meta"): Map<string, number> {
  const porId = new Map<string, number>();
  for (const evento of eventos) if (evento.motivo === motivo) porId.set(evento.origem, (porId.get(evento.origem) ?? 0) + evento.xp);
  return new Map([...porId].filter(([, xp]) => xp > 0));
}
