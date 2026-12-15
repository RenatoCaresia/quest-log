// As quests e as metas ativas no Início e a faixa de resumo no fim (QL-08):
// docs/features/ql-08-inicio-e-perfil.feature.
import type { Midia } from "@/lib/busca/resultado";
import type { NumerosDeQuemEntrou } from "@/lib/perfil/servidor";
import type { CartaoDaQuest } from "@/lib/quests/tela";
import type { AnoDasMetas } from "@/lib/quests/tela-das-metas";

/** Uma quest ou uma meta ativa no Início, com o que a tela de Quests mostra dela. */
export type QuestNoInicio = Pick<CartaoDaQuest, "id" | "titulo" | "placar" | "fracao" | "prazo" | "ate" | "recompensa" | "andamentoFalado"> & {
  /** A mídia da cor da barra; null na quest de qualquer mídia. */
  midia: Midia | null;
};

/**
 * O que entra em "Quests" no Início: as side quests ativas, na ordem da tela de Quests (do prazo
 * mais perto para o mais longe), e depois as metas ativas do ano de hoje, na ordem das metas.
 * As completadas, as que falharam, as desistidas e as metas de outros anos ficam na tela de Quests.
 */
export function questsNoInicio(ativas: readonly CartaoDaQuest[], anos: readonly AnoDasMetas[], anoDeHoje: number): QuestNoInicio[] {
  const metas = (anos.find((ano) => ano.ano === anoDeHoje)?.lugares ?? []).flatMap((lugar) =>
    lugar.meta !== null && lugar.meta.estado === "ativa" ? [lugar.meta] : [],
  );
  return [...ativas.filter((quest) => quest.estado === "ativa"), ...metas].map(
    ({ id, titulo, midia, placar, fracao, prazo, ate, recompensa, andamentoFalado }) => ({ id, titulo, midia, placar, fracao, prazo, ate, recompensa, andamentoFalado }),
  );
}

/** Um número da faixa de resumo: "42" e "no backlog". */
export type NumeroDoResumo = { numero: string; legenda: string };

const numero = (valor: number) => valor.toLocaleString("pt-BR");
const plural = (valor: number, um: string, varios: string) => (valor === 1 ? um : varios);

/**
 * A faixa de resumo, no fim do Início: o total no backlog, os concluídos pela primeira vez no ano,
 * e as páginas lidas e os episódios vistos no ano. Os mesmos números do Perfil.
 */
export function resumoDoInicio({ ano, midias, progresso }: Pick<NumerosDeQuemEntrou, "ano" | "midias" | "progresso">): NumeroDoResumo[] {
  const todas = Object.values(midias);
  const noBacklog = todas.reduce((soma, midia) => soma + midia.noBacklog, 0);
  const concluidos = todas.reduce((soma, midia) => soma + midia.concluidosNoAno, 0);
  const { paginas, episodios } = progresso.noAno;
  return [
    { numero: numero(noBacklog), legenda: "no backlog" },
    { numero: numero(concluidos), legenda: `${plural(concluidos, "concluído", "concluídos")} em ${ano}` },
    { numero: numero(paginas), legenda: plural(paginas, "página lida", "páginas lidas") },
    { numero: numero(episodios), legenda: plural(episodios, "episódio visto", "episódios vistos") },
  ];
}
