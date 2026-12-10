// O que a tela escreve sobre o XP (QL-05, docs/features/ql-05-xp-e-niveis.feature) e sobre as
// conquistas que uma ação desbloqueia (QL-06, docs/features/ql-06-conquistas.feature).
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";
import { mudancaDeNivel } from "@/domain/progressao/nivel";
import { XP_DA_CONQUISTA, xpDoItem, type EstadoDoItem } from "@/domain/progressao/xp";
import { nomeDaConquista } from "@/lib/conquistas/tela";

/**
 * O aviso depois de uma mudança no XP: o XP da ação, que entrou ou saiu (null quando ela só
 * desbloqueou conquistas, como abandonar); se mudou, o nível, contado com tudo; e as
 * conquistas desbloqueadas, cada uma com os seus +500 XP.
 */
export type AvisoDeXp = { xp: string | null; nivel: string | null; conquistas: Conquista[] };

/** "+500 XP", ao lado de cada conquista do aviso. */
export const XP_DE_CADA_CONQUISTA = `+${XP_DA_CONQUISTA.toLocaleString("pt-BR")} XP`;

/**
 * O aviso de ir de um XP total a outro, com as conquistas que a mudança desbloqueou; null
 * quando o XP não mudou (trocar a nota).
 */
export function avisoDeXp(antes: number, depois: number, conquistas: readonly Conquista[] = []): AvisoDeXp | null {
  const diferenca = depois - antes;
  if (diferenca === 0) return null;
  const daAcao = diferenca - conquistas.length * XP_DA_CONQUISTA;
  // O sinal de menos tipográfico (U+2212), que o leitor de tela lê como "menos".
  const sinal = daAcao > 0 ? "+" : "−";
  const mudanca = mudancaDeNivel(antes, depois);
  return {
    xp: daAcao === 0 ? null : `${sinal}${Math.abs(daAcao).toLocaleString("pt-BR")} XP`,
    nivel: mudanca && `Você ${mudanca.tipo === "subiu" ? "chegou" : "voltou"} ao nível ${mudanca.nivel}`,
    conquistas: CONQUISTAS.filter((conquista) => conquistas.includes(conquista)),
  };
}

/** "Conquista desbloqueada: Cinéfilo I", a frase de cada conquista do aviso. */
export function textoDaConquistaDesbloqueada(conquista: Conquista): string {
  return `Conquista desbloqueada: ${nomeDaConquista(conquista)}`;
}

/**
 * O aviso numa frase só, para o leitor de tela ouvir o mesmo que aparece: "+500 XP, Você
 * chegou ao nível 2, Conquista desbloqueada: Primeiro Passo, +500 XP".
 */
export function frasesDoAviso(aviso: AvisoDeXp): string {
  const conquistas = aviso.conquistas.map((conquista) => `${textoDaConquistaDesbloqueada(conquista)}, ${XP_DE_CADA_CONQUISTA}`);
  return [aviso.xp, aviso.nivel, ...conquistas].filter(Boolean).join(", ");
}

/** A pergunta antes de desmarcar a conclusão, com o XP que o item deixa de valer. */
export function perguntaDeDesmarcar(item: EstadoDoItem): string {
  return `Desmarcar a conclusão tira ${xpDoItem(item).toLocaleString("pt-BR")} XP.`;
}
