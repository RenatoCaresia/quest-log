// O que a tela escreve sobre o XP (QL-05, docs/features/ql-05-xp-e-niveis.feature).
import type { ConquistaDeAgora } from "@/lib/conquistas/tela";
import { mudancaDeNivel } from "@/domain/progressao/nivel";
import { xpDoItem, type EstadoDoItem } from "@/domain/progressao/xp";
import { textoDaQuestCompletada, type QuestCompletada } from "@/lib/quests/tela";
import { textoDaMetaCompletada, type MetaCompletada } from "@/lib/quests/tela-das-metas";

/**
 * O aviso depois de uma mudança no XP: o XP da ação, que entrou ou saiu (null quando ele veio todo
 * das quests e das metas); se mudou, o nível, contado com tudo; e as side quests e as metas
 * completadas, cada uma com a recompensa (QL-07).
 */
export type AvisoDeXp = {
  xp: string | null;
  nivel: string | null;
  recompensas: { texto: string; xp: string }[];
};

/**
 * O aviso de ir de um XP total a outro, com as quests e as metas que a mudança completou; null quando
 * o XP não mudou (trocar a nota).
 */
export function avisoDeXp(
  antes: number,
  depois: number,
  quests: readonly QuestCompletada[] = [],
  metas: readonly MetaCompletada[] = [],
  descobertas: readonly Pick<ConquistaDeAgora, "nome" | "raridade" | "xp">[] = [],
): AvisoDeXp | null {
  void descobertas;
  const diferenca = depois - antes;
  if (diferenca === 0) return null;
  const dasQuests = [...quests, ...metas].reduce((soma, quest) => soma + quest.xp, 0);
  const daAcao = diferenca - dasQuests;
  // O sinal de menos tipográfico (U+2212), que o leitor de tela lê como "menos".
  const sinal = daAcao > 0 ? "+" : "−";
  const mudanca = mudancaDeNivel(antes, depois);
  return {
    xp: daAcao === 0 ? null : `${sinal}${Math.abs(daAcao).toLocaleString("pt-BR")} XP`,
    nivel: mudanca && `Você ${mudanca.tipo === "subiu" ? "chegou" : "voltou"} ao nível ${mudanca.nivel}`,
    recompensas: [
      ...quests.map((quest) => ({ texto: textoDaQuestCompletada(quest.titulo), xp: `+${quest.xp.toLocaleString("pt-BR")} XP` })),
      ...metas.map((meta) => ({ texto: textoDaMetaCompletada(meta.titulo), xp: `+${meta.xp.toLocaleString("pt-BR")} XP` })),
    ],
  };
}

/**
 * O aviso numa frase só, para o leitor de tela ouvir o mesmo que aparece: "+500 XP, Você
 * chegou ao nível 2, Quest completada: Concluir 2 filmes em 7 dias, +500 XP".
 */
export function frasesDoAviso(aviso: AvisoDeXp): string {
  const recompensas = aviso.recompensas.map(({ texto, xp }) => `${texto}, ${xp}`);
  return [aviso.xp, aviso.nivel, ...recompensas].filter(Boolean).join(", ");
}

const DA_MIDIA: Record<EstadoDoItem["midia"], string> = { filme: "do filme", serie: "da série", livro: "do livro", jogo: "do jogo" };

/**
 * A pergunta antes de desmarcar a conclusão, com o XP que sai: o do item e o das quests e da meta
 * que ele completou e que seriam desfeitas (decidido em 10/12/2026 e, para a meta, em 11/12/2026).
 * "Desmarcar a conclusão tira 8.250 XP: 500 do filme, 250 da quest "Concluir 1 filme em 7 dias" e
 * 7.500 da meta "Assistir 30 filmes"."
 */
export function perguntaDeDesmarcar(
  item: EstadoDoItem,
  quests: readonly QuestCompletada[] = [],
  meta: MetaCompletada | null = null,
): string {
  const xp = (valor: number) => valor.toLocaleString("pt-BR");
  const doItem = xpDoItem(item);
  const dasQuests = quests.reduce((soma, quest) => soma + quest.xp, 0);
  const partes = [`${xp(doItem)} ${DA_MIDIA[item.midia]}`];
  if (quests.length === 1) partes.push(`${xp(dasQuests)} da quest "${quests[0].titulo}"`);
  if (quests.length > 1) partes.push(`${xp(dasQuests)} de ${quests.length} quests`);
  if (meta) partes.push(`${xp(meta.xp)} da meta "${meta.titulo}"`);
  const total = doItem + dasQuests + (meta?.xp ?? 0);
  if (partes.length === 1) return `Desmarcar a conclusão tira ${xp(total)} XP.`;
  return `Desmarcar a conclusão tira ${xp(total)} XP: ${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}.`;
}
