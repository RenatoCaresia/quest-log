// As conquistas (docs/regras-do-jogo.md, "Conquistas"; docs/features/ql-06-conquistas.feature).
// Cada regra diz quando foi cumprida pelas datas dos itens de agora: a da conclusão atual e a
// da nota atual. A mesma conta dá a data de quem conclui hoje e a das conquistas retroativas
// (decidido em 10/12/2026). As contagens seguem o estado atual, como o XP.
import type { StatusDoItem } from "@/domain/backlog/status";
import type { Relogio } from "@/domain/backlog/texto-do-status";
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
    case "primeiro-passo":
      return enesima(conclusoes(), 1);
    case "maratonista": {
      // A terceira conclusão que cabe, com as duas anteriores, em 7 dias corridos no fuso.
      const ordenadas = [...conclusoes()].sort(porData);
      const dia = (instante: string) => diaNoFuso(instante, fuso);
      return ordenadas.find((data, i) => i >= 2 && dia(data) - dia(ordenadas[i - 2]) <= 6) ?? null;
    }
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
  }
}

/** Uma conquista a desbloquear e a data dela. */
export type Desbloqueio = { conquista: Conquista; em: string };

/**
 * As conquistas cumpridas que ainda não foram desbloqueadas, na ordem das regras do jogo, cada
 * uma com a data de quando foi cumprida. A desbloqueada fica, mesmo sem cumprir mais a regra.
 */
export function conquistasADesbloquear(historico: Historico, desbloqueadas: ReadonlySet<Conquista>, fuso: string): Desbloqueio[] {
  return CONQUISTAS.filter((conquista) => !desbloqueadas.has(conquista)).flatMap((conquista) => {
    const em = quandoFoiCumprida(conquista, historico, fuso);
    return em === null ? [] : [{ conquista, em }];
  });
}

/** Quanto da regra a pessoa já cumpriu, para a conquista trancada: "4 / 10". */
export type Placar = { atual: number; meta: number };

/**
 * O placar de uma conquista trancada, pelo estado atual, parado na meta (decidido em
 * 10/12/2026). O do Maratonista conta as conclusões de hoje e dos 6 dias antes, no fuso.
 */
export function placar(conquista: Conquista, historico: Historico, relogio: Relogio): Placar {
  const { atual, meta } = contagem(conquista, historico, relogio);
  return { atual: Math.min(atual, meta), meta };
}

function contagem(conquista: Conquista, historico: Historico, relogio: Relogio): Placar {
  const concluidos = (midia?: Midia) =>
    historico.itens.filter((item) => item.status === "concluido" && (midia === undefined || item.midia === midia)).length;
  switch (conquista) {
    case "primeiro-passo":
      return { atual: concluidos(), meta: 1 };
    case "maratonista": {
      // Hoje e os 6 dias antes, contados no fuso de quem usa.
      const hoje = diaNoFuso(relogio.agora.toISOString(), relogio.fuso);
      const naSemana = historico.itens.filter(
        (item) => item.status === "concluido" && hoje - diaNoFuso(item.statusDesde, relogio.fuso) <= 6,
      );
      return { atual: naSemana.length, meta: 3 };
    }
    case "cinefilo-1":
      return { atual: concluidos("filme"), meta: 10 };
    case "seriador-1":
      return { atual: concluidos("serie"), meta: 5 };
    case "leitor-1":
      return { atual: concluidos("livro"), meta: 5 };
    case "zerador-1":
      return { atual: concluidos("jogo"), meta: 5 };
    case "multiverso":
      return { atual: MIDIAS.filter((midia) => concluidos(midia) > 0).length, meta: MIDIAS.length };
    case "critico":
      return { atual: historico.itens.filter((item) => item.avaliadoEm !== null).length, meta: 10 };
    case "missao-cumprida":
      return { atual: historico.sideQuestsCompletadasEm.length, meta: 1 };
    case "desapego":
      return { atual: historico.itens.filter((item) => item.status === "abandonado").length, meta: 1 };
  }
}

const porData = (a: string, b: string) => Date.parse(a) - Date.parse(b);

/** O dia de um instante no fuso de quem usa, contado em dias desde 1970: 23h em São Paulo ainda é hoje. */
function diaNoFuso(instante: string, fuso: string): number {
  const data = new Intl.DateTimeFormat("en-CA", { timeZone: fuso, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(instante));
  return Date.parse(data) / 86_400_000;
}

/** A n-ésima data mais antiga (1 é a mais antiga): quando a contagem chegou a n. null se não chegou. */
function enesima(datas: readonly string[], n: number): string | null {
  return [...datas].sort(porData)[n - 1] ?? null;
}
