// Os números do Perfil (QL-08, decididos em 14/12/2026): docs/features/ql-08-inicio-e-perfil.feature.
import type { Relogio } from "@/domain/backlog/texto-do-status";
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ItemParaQuests } from "@/domain/quests/side-quests";
import type { Midia } from "@/lib/busca/resultado";

/** Um item do backlog como o Perfil conta: a mídia, o status, a primeira conclusão e a nota (de 1 a 10). */
export type ItemDoPerfil = ItemParaQuests & { nota: number | null };

/** Os números de uma mídia: o total no backlog, os concluídos, os concluídos no ano e a média das notas. */
export type NumerosDaMidia = { noBacklog: number; concluidos: number; concluidosNoAno: number; media: number | null };

/** Os números do Perfil no ano de hoje, no fuso de quem usa. */
export type NumerosDoPerfil = { ano: number; midias: Record<Midia, NumerosDaMidia>; status: Record<StatusDoItem, number> };

/**
 * A média das notas que a pessoa deu, em estrelas, com uma casa e a metade para cima (3,75 fica
 * 3,8). As notas vêm como o banco guarda, de 1 a 10 (cada ponto é meia estrela). null sem nenhuma.
 */
export function mediaDasNotas(notas: readonly number[]): number | null {
  if (notas.length === 0) return null;
  const soma = notas.reduce((total, nota) => total + nota, 0);
  // Em décimos de estrela: a soma em meias estrelas vezes 10, dividida por 2 por nota. A conta
  // começa em inteiros, para a metade exata (37,5) não virar 37,4999… e arredondar para baixo.
  return Math.round((soma * 10) / (2 * notas.length)) / 10;
}

/** Os números de cada mídia e de cada status, com os do ano de hoje. */
export function numerosDoPerfil(itens: readonly ItemDoPerfil[], relogio: Relogio): NumerosDoPerfil {
  void itens;
  void relogio;
  const zerada: NumerosDaMidia = { noBacklog: 0, concluidos: 0, concluidosNoAno: 0, media: null };
  return {
    ano: 0,
    midias: { filme: zerada, serie: zerada, jogo: zerada, livro: zerada },
    status: { quero: 0, em_andamento: 0, pausado: 0, concluido: 0, abandonado: 0 },
  };
}
