// As conquistas (docs/regras-do-jogo.md, "Conquistas"; docs/features/ql-06-conquistas.feature).
// Cada regra diz quando foi cumprida pelas datas dos itens de agora: a da conclusão atual e a
// da nota atual. A mesma conta dá a data de quem conclui hoje e a das conquistas retroativas
// (decidido em 10/12/2026). As contagens seguem o estado atual, como o XP.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";

/** As conquistas, na ordem das regras do jogo. */
export const CONQUISTAS = [
  "primeiro-passo",
  "maratonista",
  "cinefilo-1",
  "seriador-1",
  "leitor-1",
  "zerador-1",
  "multiverso",
  "critico",
  "missao-cumprida",
  "desapego",
] as const;

export type Conquista = (typeof CONQUISTAS)[number];

/** O que importa num item do backlog para as conquistas. */
export type ItemParaConquistas = {
  midia: Midia;
  status: StatusDoItem;
  /** Desde quando o item está no status de agora: a data da conclusão atual, se está concluído. */
  statusDesde: string;
  /** Quando o item ganhou a nota de agora; null sem nota. */
  avaliadoEm: string | null;
};

/** O que a pessoa tem agora: os itens do backlog e quando completou cada side quest (QL-07). */
export type Historico = { itens: readonly ItemParaConquistas[]; sideQuestsCompletadasEm: readonly string[] };

const MIDIAS: readonly Midia[] = ["filme", "serie", "livro", "jogo"];

/** Quando a conquista foi cumprida, pelas datas de agora; null se ainda não foi. */
export function quandoFoiCumprida(conquista: Conquista, historico: Historico, fuso: string): string | null {
  // As datas das conclusões de agora, de todas as mídias ou de uma.
  const conclusoes = (midia?: Midia) =>
    historico.itens.filter((item) => item.status === "concluido" && (midia === undefined || item.midia === midia)).map((item) => item.statusDesde);

  switch (conquista) {
    case "cinefilo-1":
      return enesima(conclusoes("filme"), 10);
    case "seriador-1":
      return enesima(conclusoes("serie"), 5);
    case "leitor-1":
      return enesima(conclusoes("livro"), 5);
    case "zerador-1":
      return enesima(conclusoes("jogo"), 5);
    case "multiverso": {
      const primeiras = MIDIAS.map((midia) => enesima(conclusoes(midia), 1));
      return primeiras.includes(null) ? null : enesima(primeiras as string[], MIDIAS.length);
    }
    case "critico":
      return enesima(historico.itens.flatMap((item) => (item.avaliadoEm === null ? [] : [item.avaliadoEm])), 10);
    case "missao-cumprida":
      return enesima(historico.sideQuestsCompletadasEm, 1);
    case "desapego":
      return enesima(historico.itens.filter((item) => item.status === "abandonado").map((item) => item.statusDesde), 1);
    case "primeiro-passo":
    case "maratonista":
      return enesima(conclusoes(), 1);
  }
}

/** A n-ésima data mais antiga (1 é a mais antiga): quando a contagem chegou a n. null se não chegou. */
function enesima(datas: readonly string[], n: number): string | null {
  return [...datas].sort((a, b) => Date.parse(a) - Date.parse(b))[n - 1] ?? null;
}
