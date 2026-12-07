// O que a tela escreve sobre o XP (QL-05, docs/features/ql-05-xp-e-niveis.feature).
import { mudancaDeNivel } from "@/domain/progressao/nivel";
import { xpDoItem, type EstadoDoItem } from "@/domain/progressao/xp";

/** O aviso depois de uma mudança no XP: o XP que entrou ou saiu e, se mudou, o nível. */
export type AvisoDeXp = { xp: string; nivel: string | null };

/** O aviso de ir de um XP total a outro; null quando o XP não mudou (trocar a nota). */
export function avisoDeXp(antes: number, depois: number): AvisoDeXp | null {
  const diferenca = depois - antes;
  if (diferenca === 0) return null;
  // O sinal de menos tipográfico (U+2212), que o leitor de tela lê como "menos".
  const sinal = diferenca > 0 ? "+" : "−";
  const mudanca = mudancaDeNivel(antes, depois);
  return {
    xp: `${sinal}${Math.abs(diferenca).toLocaleString("pt-BR")} XP`,
    nivel: mudanca && `Você ${mudanca.tipo === "subiu" ? "chegou" : "voltou"} ao nível ${mudanca.nivel}`,
  };
}

/** A pergunta antes de desmarcar a conclusão, com o XP que o item deixa de valer. */
export function perguntaDeDesmarcar(item: EstadoDoItem): string {
  return `Desmarcar a conclusão tira ${xpDoItem(item).toLocaleString("pt-BR")} XP.`;
}
