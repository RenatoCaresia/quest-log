// Minha trajetória no Perfil (QL-13, fatia 5): docs/features/ql-13-perfil.feature. Cada obra concluída
// conta uma vez, no dia que a pessoa disse. O XP, as quests e as metas continuam no dia do registro.
import { diaDoStatus } from "@/domain/backlog/data-do-status";
import { STATUS, type StatusDoItem } from "@/domain/backlog/status";
import type { Midia } from "@/lib/busca/resultado";
import { mediaDasNotas, progressoDesdeSempre, type ProgressoLido } from "./numeros";

/** Um item do backlog como a trajetória lê. A nota vai de 1 a 10: cada ponto é meia estrela. */
export type ItemDaTrajetoria = { midia: Midia; status: StatusDoItem; statusDesde: string; dataDoStatus: string | null; nota: number | null };

/** As obras concluídas, da mais recente para a mais antiga, cada uma com o dia em que terminou ("2024-03-03"). */
export function conclusoes<T extends ItemDaTrajetoria>(itens: readonly T[], fuso: string): (T & { dia: string })[] {
  return itens
    .filter((item) => item.status === "concluido")
    .map((item) => ({ ...item, dia: diaDoStatus(item, fuso) }))
    .sort((uma, outra) => outra.dia.localeCompare(uma.dia) || Date.parse(outra.statusDesde) - Date.parse(uma.statusDesde));
}

/** "sempre" é desde sempre; um número é o ano. */
export type Periodo = "sempre" | number;
/** O que a pessoa escolheu ver. Sem mídia, são todas. */
export type Recorte = { periodo: Periodo; midia: Midia | null };

type NoDia = { dia: string };
const anoDe = ({ dia }: NoDia) => Number(dia.slice(0, 4));

/** As obras do período e da mídia escolhidos, na mesma ordem. */
export function noRecorte<T extends NoDia & { midia: Midia }>(obras: readonly T[], recorte: Recorte): T[] {
  return obras.filter((obra) => (recorte.periodo === "sempre" || anoDe(obra) === recorte.periodo) && (recorte.midia === null || obra.midia === recorte.midia));
}

/** Os anos em que a pessoa concluiu alguma obra, do mais recente para o mais antigo. */
export function anosComConclusoes(obras: readonly NoDia[]): number[] {
  return [...new Set(obras.map(anoDe))].sort((um, outro) => outro - um);
}

/** Quantas obras são e a média das notas delas, em estrelas; null se nenhuma tem nota. */
export function resumoDasObras(obras: readonly { nota: number | null }[]): { quantas: number; media: number | null } {
  return { quantas: obras.length, media: mediaDasNotas(obras.flatMap(({ nota }) => (nota === null ? [] : [nota]))) };
}

/** As páginas e os episódios registrados no período. O ano que não veio não teve registro. */
export function progressoDoPeriodo(porAno: readonly ({ ano: number } & ProgressoLido)[], periodo: Periodo): ProgressoLido {
  return progressoDesdeSempre(porAno.filter(({ ano }) => periodo === "sempre" || ano === periodo));
}

/** Os doze meses de um ano ("2024-03"). Um mês que ainda não chegou não dá para abrir. */
export function mesesDoAno(ano: number, hoje: string): { mes: string; chegou: boolean }[] {
  return Array.from({ length: 12 }, (_, posicao) => {
    const mes = `${ano}-${String(posicao + 1).padStart(2, "0")}`;
    // "2026-11" vem antes de "2026-11-01": o mês de hoje já conta desde o dia 1.
    return { mes, chegou: mes <= hoje };
  });
}

/** As obras que terminaram num mês, na mesma ordem. */
export function obrasDoMes<T extends NoDia>(obras: readonly T[], mes: string): T[] {
  return obras.filter(({ dia }) => dia.startsWith(mes));
}

/**
 * O mês que fica aberto na estante: o que a pessoa escolheu, enquanto o ano dele está à vista, ou o da
 * última conclusão desses anos. As obras vêm da mais recente para a mais antiga; null sem nenhuma.
 */
export function mesAberto(escolhido: string | null, anos: readonly number[], obras: readonly NoDia[]): string | null {
  if (escolhido !== null && anos.includes(Number(escolhido.slice(0, 4)))) return escolhido;
  return obras.find((obra) => anos.includes(anoDe(obra)))?.dia.slice(0, 7) ?? null;
}

/** Quantas capas um mês mostra, e quantos anos a estante mostra, antes do botão de ver o resto. */
export const CAPAS_DO_MES = 12;
export const ANOS_NA_ESTANTE = 3;

/** Os primeiros da lista, até o limite, e quantos ficam atrás do botão. Com `tudo`, a lista inteira. */
export function osPrimeiros<T>(lista: readonly T[], limite: number, tudo: boolean): { visiveis: T[]; resto: number } {
  const visiveis = lista.slice(0, tudo ? undefined : limite);
  return { visiveis, resto: lista.length - visiveis.length };
}

/** Quantas obras têm cada nota, de meia estrela a cinco (de 1 a 10), e quantas estão sem nota. */
export function contarNotas(obras: readonly { nota: number | null }[]): { porNota: { nota: number; quantas: number }[]; semNota: number } {
  const quantas = (nota: number | null) => obras.filter((obra) => obra.nota === nota).length;
  const notas = Array.from({ length: 10 }, (_, posicao) => posicao + 1);
  return { porNota: notas.map((nota) => ({ nota, quantas: quantas(nota) })), semNota: quantas(null) };
}

/** Quantos títulos de cada mídia estão em cada status, agora. */
export type StatusPorMidia = Record<Midia, Record<StatusDoItem, number>>;

const totaisPorStatus = (total: (status: StatusDoItem) => number) =>
  Object.fromEntries(STATUS.map((status) => [status, total(status)])) as Record<StatusDoItem, number>;

/** O backlog de agora, por mídia e por status, de qualquer ano. */
export function statusPorMidia(itens: readonly { midia: Midia; status: StatusDoItem }[]): StatusPorMidia {
  const da = (midia: Midia) => totaisPorStatus((status) => itens.filter((item) => item.midia === midia && item.status === status).length);
  return { filme: da("filme"), serie: da("serie"), jogo: da("jogo"), livro: da("livro") };
}

/** Os totais por status de uma mídia; sem mídia, a soma de todas. */
export function statusDaMidia(porMidia: StatusPorMidia, midia: Midia | null): Record<StatusDoItem, number> {
  if (midia !== null) return porMidia[midia];
  return totaisPorStatus((status) => Object.values(porMidia).reduce((soma, totais) => soma + totais[status], 0));
}
