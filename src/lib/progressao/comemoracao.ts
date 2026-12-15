// As contas da comemoração de concluir (QL-05, decidida em 15/12/2026): o que a ação deu, cada
// prêmio com o seu XP e como a barra do nível enche. As regras estão em docs/regras-do-jogo.md, e
// nenhuma muda aqui.
import { CONQUISTAS, type Conquista } from "@/domain/conquistas/conquistas";
import { calcularNivel, xpParaAlcancarNivel } from "@/domain/progressao/nivel";
import { XP_DA_CONQUISTA } from "@/domain/progressao/xp";
import { nomeDaConquista } from "@/lib/conquistas/tela";
import type { MudancaDeXp } from "./servidor";

/** Uma quest ou meta completada, ou uma conquista desbloqueada, com o seu XP. */
export type PremioDaComemoracao = { rotulo: string; nome: string; xp: number; conquista: Conquista | null };

export type PlanoDaComemoracao = {
  /** O XP total antes e depois de concluir. */
  antes: number;
  depois: number;
  /** O XP só de concluir, sem os prêmios. */
  acao: number;
  /** As quests, as metas e as conquistas, na ordem em que aparecem. */
  premios: PremioDaComemoracao[];
};

/** O que comemorar numa mudança de XP; null quando ela não deu XP (concluir de novo). */
export function planoDaComemoracao({ antes, depois, conquistas = [], quests = [], metas = [] }: MudancaDeXp): PlanoDaComemoracao | null {
  if (depois <= antes) return null;
  const premios: PremioDaComemoracao[] = [
    ...quests.map(({ titulo, xp }) => ({ rotulo: "Quest completada", nome: titulo, xp, conquista: null })),
    ...metas.map(({ titulo, xp }) => ({ rotulo: "Meta completada", nome: titulo, xp, conquista: null })),
    ...CONQUISTAS.filter((conquista) => conquistas.includes(conquista)).map((conquista) => ({
      rotulo: "Conquista desbloqueada",
      nome: nomeDaConquista(conquista),
      xp: XP_DA_CONQUISTA,
      conquista,
    })),
  ];
  const dosPremios = premios.reduce((soma, premio) => soma + premio.xp, 0);
  return { antes, depois, acao: Math.max(0, depois - antes - dosPremios), premios };
}

/** Um pedaço do caminho da barra, dentro de um nível; `sobe` quando ele termina no nível seguinte. */
export type TrechoDoXp = { nivel: number; de: number; ate: number; sobe: boolean };

/** O caminho de um XP a outro, um trecho por nível: a barra enche, o nível sobe, e ela recomeça. */
export function trechosDoXp(de: number, ate: number): TrechoDoXp[] {
  const trechos: TrechoDoXp[] = [];
  let aqui = de;
  let nivel = calcularNivel(de);
  while (xpParaAlcancarNivel(nivel + 1) <= ate) {
    const proximo = xpParaAlcancarNivel(nivel + 1);
    trechos.push({ nivel, de: aqui, ate: proximo, sobe: true });
    aqui = proximo;
    nivel++;
  }
  if (aqui < ate) trechos.push({ nivel, de: aqui, ate, sobe: false });
  return trechos;
}

/**
 * A barra de um nível, em partes de 0 a 1: o que a pessoa já tinha nele antes de concluir e até
 * onde foi agora. E quanto falta para o próximo.
 */
export function barraDoNivel(nivel: number, xpDeAntes: number, xpAgora: number): { tinha: number; agora: number; falta: number } {
  const inicio = xpParaAlcancarNivel(nivel);
  const proximo = xpParaAlcancarNivel(nivel + 1);
  const parte = (xp: number) => Math.min(1, Math.max(0, (xp - inicio) / (proximo - inicio)));
  return { tinha: parte(xpDeAntes), agora: parte(xpAgora), falta: Math.max(0, proximo - xpAgora) };
}
