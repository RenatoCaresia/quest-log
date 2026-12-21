// O que a comemoração de uma quest ou de uma meta mostra além do título e do XP (QL-07, decidido em
// 21/12/2026): os títulos que contaram, quanto antes do prazo ela saiu e o próximo passo.
import { diaNoFuso, type Relogio } from "@/domain/datas";
import { anosDaNovaMeta } from "@/domain/quests/metas";
import { diasQueFaltam } from "@/domain/quests/side-quests";
import type { Midia } from "@/lib/busca/resultado";
import { ANCORA_DA_NOVA_QUEST, type QuestCompletada } from "./tela";
import { ancoraDaNovaMeta, paginasLidas } from "./tela-das-metas";

/** Um título que contou, com o mês em que ele contou ("julho"). */
export type ObraDoPremio = { id: string; midia: Midia; titulo: string; autoria: string | null; capa: string | null; mes: string };

/** Uma quest ou uma meta que uma mudança no backlog completou, pronta para comemorar. */
export type PremioCompletado = QuestCompletada & {
  /** null na quest de qualquer mídia. */
  midia: Midia | null;
  quantidade: number;
  /** Só na meta. */
  ano: number | null;
  /** Na ordem em que caem; vazia se o banco não respondeu. */
  obras: ObraDoPremio[];
  fato: string;
  proximo: Convite | null;
};

/** Um link para o próximo passo. */
export type Convite = { texto: string; href: string };

/** "9 dias antes do prazo"; no último dia, "no último dia do prazo". */
export function fatoDaQuest(terminaEm: string, completadaEm: Date, fuso: string): string {
  return quantoAntes(terminaEm, completadaEm, fuso, "do prazo", "no último dia do prazo");
}

/** "10 dias antes de o ano acabar" e, na meta de livros com páginas marcadas, "7.412 páginas lidas no ano". */
export function fatoDaMeta({ midia, terminaEm }: { midia: Midia; terminaEm: string }, paginas: number, completadaEm: Date, fuso: string): string {
  if (midia === "livro" && paginas > 0) return `${paginasLidas(paginas)} no ano`;
  return quantoAntes(terminaEm, completadaEm, fuso, "de o ano acabar", "no último dia do ano");
}

function quantoAntes(terminaEm: string, completadaEm: Date, fuso: string, de: string, noUltimoDia: string): string {
  // O último dia é o que acaba no instante do fim do prazo.
  const ultimoDia = diaNoFuso(new Date(Date.parse(terminaEm) - 1), fuso);
  const dias = diasQueFaltam({ agora: completadaEm, fuso }, ultimoDia);
  if (dias <= 0) return noUltimoDia;
  return `${dias} ${dias === 1 ? "dia" : "dias"} antes ${de}`;
}

/** O mês em que um título contou, no fuso de quem usa: "julho". */
export function mesDaConclusao(instante: string, fuso: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: fuso, month: "long" }).format(new Date(instante));
}

/** Depois de uma quest: a vaga dela acabou de abrir. */
export const CRIAR_OUTRA_QUEST: Convite = { texto: "Criar outra quest", href: `/quests#${ANCORA_DA_NOVA_QUEST}` };

/** Em dezembro, a meta do ano que vem da mesma mídia, se a pessoa ainda não a tem. */
export function criarASeguinte(
  { midia, ano }: { midia: Midia; ano: number },
  metas: readonly { midia: Midia; ano: number }[],
  relogio: Relogio,
): Convite | null {
  const seguinte = ano + 1;
  const jaTem = metas.some((meta) => meta.midia === midia && meta.ano === seguinte);
  if (jaTem || !anosDaNovaMeta(relogio).includes(seguinte)) return null;
  return { texto: `Criar a meta de ${seguinte}`, href: `/quests#${ancoraDaNovaMeta(midia, seguinte)}` };
}
