// O que a tela escreve sobre o XP (QL-05, docs/features/ql-05-xp-e-niveis.feature) e sobre as
// conquistas que uma ação desbloqueia (QL-06, docs/features/ql-06-conquistas.feature).
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";
import { mudancaDeNivel } from "@/domain/progressao/nivel";
import { XP_DA_CONQUISTA, xpDoItem, type EstadoDoItem } from "@/domain/progressao/xp";
import { nomeDaConquista } from "@/lib/conquistas/tela";
import { textoDaQuestCompletada, type QuestCompletada } from "@/lib/quests/tela";

/**
 * O aviso depois de uma mudança no XP: o XP da ação, que entrou ou saiu (null quando ela só
 * desbloqueou conquistas, como abandonar); se mudou, o nível, contado com tudo; as side quests
 * completadas, cada uma com a recompensa (QL-07); e as conquistas desbloqueadas, cada uma com os
 * seus +500 XP.
 */
export type AvisoDeXp = {
  xp: string | null;
  nivel: string | null;
  quests: { texto: string; xp: string }[];
  conquistas: Conquista[];
};

/** "+500 XP", ao lado de cada conquista do aviso. */
export const XP_DE_CADA_CONQUISTA = `+${XP_DA_CONQUISTA.toLocaleString("pt-BR")} XP`;

/**
 * O aviso de ir de um XP total a outro, com as conquistas que a mudança desbloqueou e as quests
 * que ela completou; null quando o XP não mudou (trocar a nota).
 */
export function avisoDeXp(
  antes: number,
  depois: number,
  conquistas: readonly Conquista[] = [],
  quests: readonly QuestCompletada[] = [],
): AvisoDeXp | null {
  const diferenca = depois - antes;
  if (diferenca === 0) return null;
  const dasQuests = quests.reduce((soma, quest) => soma + quest.xp, 0);
  const daAcao = diferenca - conquistas.length * XP_DA_CONQUISTA - dasQuests;
  // O sinal de menos tipográfico (U+2212), que o leitor de tela lê como "menos".
  const sinal = daAcao > 0 ? "+" : "−";
  const mudanca = mudancaDeNivel(antes, depois);
  return {
    xp: daAcao === 0 ? null : `${sinal}${Math.abs(daAcao).toLocaleString("pt-BR")} XP`,
    nivel: mudanca && `Você ${mudanca.tipo === "subiu" ? "chegou" : "voltou"} ao nível ${mudanca.nivel}`,
    quests: quests.map((quest) => ({ texto: textoDaQuestCompletada(quest.titulo), xp: `+${quest.xp.toLocaleString("pt-BR")} XP` })),
    conquistas: CONQUISTAS.filter((conquista) => conquistas.includes(conquista)),
  };
}

/** "Conquista desbloqueada: Cinéfilo I", a frase de cada conquista do aviso. */
export function textoDaConquistaDesbloqueada(conquista: Conquista): string {
  return `Conquista desbloqueada: ${nomeDaConquista(conquista)}`;
}

/**
 * O aviso numa frase só, para o leitor de tela ouvir o mesmo que aparece: "+500 XP, Você
 * chegou ao nível 2, Quest completada: Concluir 2 filmes em 7 dias, +500 XP, Conquista
 * desbloqueada: Missão Cumprida, +500 XP".
 */
export function frasesDoAviso(aviso: AvisoDeXp): string {
  const quests = aviso.quests.map((quest) => `${quest.texto}, ${quest.xp}`);
  const conquistas = aviso.conquistas.map((conquista) => `${textoDaConquistaDesbloqueada(conquista)}, ${XP_DE_CADA_CONQUISTA}`);
  return [aviso.xp, aviso.nivel, ...quests, ...conquistas].filter(Boolean).join(", ");
}

const DA_MIDIA: Record<EstadoDoItem["midia"], string> = { filme: "do filme", serie: "da série", livro: "do livro", jogo: "do jogo" };

/**
 * A pergunta antes de desmarcar a conclusão, com o XP que sai: o do item e o das quests que ele
 * completou e que seriam desfeitas (decidido em 10/12/2026). "Desmarcar a conclusão tira 1.000
 * XP: 500 do filme e 500 da quest "Concluir 2 filmes em 7 dias"."
 */
export function perguntaDeDesmarcar(item: EstadoDoItem, quests: readonly QuestCompletada[] = []): string {
  const xp = (valor: number) => valor.toLocaleString("pt-BR");
  const doItem = xpDoItem(item);
  if (quests.length === 0) return `Desmarcar a conclusão tira ${xp(doItem)} XP.`;
  const dasQuests = quests.reduce((soma, quest) => soma + quest.xp, 0);
  const deOnde = quests.length === 1 ? `da quest "${quests[0].titulo}"` : `de ${quests.length} quests`;
  return `Desmarcar a conclusão tira ${xp(doItem + dasQuests)} XP: ${xp(doItem)} ${DA_MIDIA[item.midia]} e ${xp(dasQuests)} ${deOnde}.`;
}
