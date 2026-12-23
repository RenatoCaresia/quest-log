import { diaDoStatus } from "../backlog/data-do-status";
import type { StatusDoItem } from "../backlog/status";
import { dataDoDia, diaNoFuso, type Relogio } from "../datas";
import { calcularNivel } from "../progressao/nivel";

/** Uma parcela do extrato de XP: positiva ao ganhar, negativa no estorno, com o instante da ação. */
export type ParcelaDeXp = { xp: number; em: string };

/** Um nível a que a pessoa chegou, e quando. */
export type NivelAlcancado = { nivel: number; em: string };

/**
 * Os níveis do histórico, do primeiro ao mais alto: cada um no dia em que a pessoa chegou a ele e não caiu mais. As
 * parcelas da mesma ação contam juntas, e uma ação que sobe dois níveis mostra só o mais alto. O nível 1 é de todos.
 */
export function niveisAlcancados(parcelas: readonly ParcelaDeXp[]): NivelAlcancado[] {
  const porAcao = new Map<number, ParcelaDeXp>();
  for (const { xp, em } of parcelas) {
    const instante = Date.parse(em);
    porAcao.set(instante, { em, xp: (porAcao.get(instante)?.xp ?? 0) + xp });
  }
  const alcancados: NivelAlcancado[] = [];
  let total = 0;
  for (const [, { xp, em }] of [...porAcao].sort(([a], [b]) => a - b)) {
    total += xp;
    const nivel = calcularNivel(Math.max(total, 0));
    while ((alcancados.at(-1)?.nivel ?? 1) > nivel) alcancados.pop();
    for (let novo = (alcancados.at(-1)?.nivel ?? 1) + 1; novo <= nivel; novo++) alcancados.push({ nivel: novo, em });
  }
  return alcancados.filter(({ em }, posicao) => em !== alcancados[posicao + 1]?.em);
}

/** O que o histórico precisa de um item do backlog. */
export type ItemDoHistorico = {
  id: string;
  status: StatusDoItem;
  statusDesde: string;
  dataDoStatus: string | null;
  nota: number | null;
  avaliadoEm: string | null;
};

/** Uma linha de obra: a conclusão, com a nota se foi dada no mesmo dia, ou a nota de outro dia. Sem `em`, o dia não tem hora. */
export type MarcoDaObra = { tipo: "obra" | "nota"; id: string; dia: string; em: string | null; nota: number | null };

/**
 * As conclusões e as notas. A conclusão fica no dia que a pessoa disse; com ele, a hora do registro não vale. A nota
 * dada no dia da conclusão é a mesma linha.
 */
export function marcosDasObras(itens: readonly ItemDoHistorico[], fuso: string): MarcoDaObra[] {
  const noFuso = (instante: string) => diaNoFuso(new Date(instante), fuso);
  return itens
    .filter(({ status }) => status === "concluido")
    .flatMap((item) => {
      const { id, nota, avaliadoEm, statusDesde } = item;
      const dia = diaDoStatus(item, fuso);
      const diaDaNota = avaliadoEm && noFuso(avaliadoEm);
      const conclusao: MarcoDaObra = { tipo: "obra", id, dia, em: dia === noFuso(statusDesde) ? statusDesde : null, nota: diaDaNota === dia ? nota : null };
      return diaDaNota && diaDaNota !== dia ? [conclusao, { tipo: "nota" as const, id, dia: diaDaNota, em: avaliadoEm, nota }] : [conclusao];
    });
}

/** Quando uma linha aconteceu. Sem `em`, o dia não tem hora. */
type NoTempo = { dia: string; em: string | null };

/**
 * As linhas separadas por dia, do mais recente ao mais antigo. Dentro do dia, a mais recente vem primeiro e a que não
 * tem hora fica por último; no mesmo instante, vale a ordem recebida.
 */
export function porDia<T extends NoTempo>(linhas: readonly T[]): { dia: string; linhas: T[] }[] {
  const hora = ({ em }: T) => (em === null ? 0 : Date.parse(em));
  const dias = Map.groupBy(linhas, ({ dia }) => dia);
  return [...dias]
    .sort(([um], [outro]) => outro.localeCompare(um))
    .map(([dia, doDia]) => ({ dia, linhas: doDia.toSorted((uma, outra) => hora(outra) - hora(uma)) }));
}

/** Os filtros do histórico, na ordem da tela. */
export const FILTROS_DO_HISTORICO = ["tudo", "obras", "notas", "conquistas", "niveis", "metas"] as const;
export type FiltroDoHistorico = (typeof FILTROS_DO_HISTORICO)[number];

/** O que uma linha do histórico pode ser. */
export type TipoDeMarco = "obra" | "de_novo" | "nota" | "conquista" | "nivel" | "quest" | "meta" | "entrada";

/** O que cada filtro mostra. "Tudo" mostra qualquer linha, e "Notas", qualquer linha com nota. */
const TIPOS_DO_FILTRO: Record<Exclude<FiltroDoHistorico, "tudo" | "notas">, readonly TipoDeMarco[]> = {
  obras: ["obra", "de_novo"],
  conquistas: ["conquista"],
  niveis: ["nivel"],
  metas: ["quest", "meta"],
};

/** Se a linha aparece no filtro. A nota que está na linha da conclusão também é uma nota. */
export function passaNoFiltro({ tipo, nota }: { tipo: TipoDeMarco; nota?: number | null }, filtro: FiltroDoHistorico): boolean {
  if (filtro === "tudo") return true;
  if (filtro === "notas") return nota != null;
  return TIPOS_DO_FILTRO[filtro].includes(tipo);
}

/** O título de um dia no histórico: "Hoje", "Ontem" ou a data, no fuso da conta. */
export function nomeDoDia(dia: string, relogio: Relogio): string {
  const hoje = diaNoFuso(relogio.agora, relogio.fuso);
  if (dia === hoje) return "Hoje";
  const ontem = new Date(`${hoje}T12:00:00Z`);
  ontem.setUTCDate(ontem.getUTCDate() - 1);
  return dia === ontem.toISOString().slice(0, 10) ? "Ontem" : dataDoDia(dia, relogio);
}

/** Quantas linhas a "Atividade recente" mostra; quantas o histórico mostra de início e a cada "Ver mais antigos". */
export const LINHAS_NO_PERFIL = 7;
export const LINHAS_NO_HISTORICO = 24;

/** As primeiras linhas do filtro, ainda separadas por dia, e quantas ficam de fora. */
export function recortar<D extends { linhas: readonly { tipo: TipoDeMarco; nota?: number | null }[] }>(
  dias: readonly D[],
  filtro: FiltroDoHistorico,
  quantas: number,
): { dias: D[]; resto: number } {
  let resto = 0;
  let cabem = quantas;
  const visiveis = dias.map((dia) => {
    const doFiltro = dia.linhas.filter((linha) => passaNoFiltro(linha, filtro));
    const linhas = doFiltro.slice(0, cabem);
    cabem -= linhas.length;
    resto += doFiltro.length - linhas.length;
    return { ...dia, linhas };
  });
  return { dias: visiveis.filter(({ linhas }) => linhas.length > 0), resto };
}
