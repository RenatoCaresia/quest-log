// As contas da comemoração de concluir (QL-05, decidida em 15/12/2026): o que a ação deu, cada
// prêmio com o seu XP e como a barra do nível enche. As regras estão em docs/regras-do-jogo.md, e
// nenhuma muda aqui.
import { calcularNivel, xpParaAlcancarNivel } from "@/domain/progressao/nivel";
import type { ConquistaDeAgora } from "@/lib/conquistas/tela";
import type { PremioCompletado } from "@/lib/quests/premio";
import type { MudancaDeXp } from "./servidor";

/** Uma quest ou meta completada, com o seu XP e o que a cena dela mostra. */
export type PremioDaComemoracao = PremioCompletado & { tipo: "quest" | "meta"; rotulo: string };

export type PlanoDaComemoracao = {
  /** O XP total antes e depois de concluir. */
  antes: number;
  depois: number;
  /** O XP só da ação, sem os prêmios nem as conquistas. */
  acao: number;
  /** As quests e as metas, na ordem em que aparecem. */
  premios: PremioDaComemoracao[];
  /** As conquistas que a ação descobriu, na ordem do banco: a mais rara conduz a cena (QL-06). */
  descobertas: ConquistaDeAgora[];
};

/** O que comemorar numa mudança de XP; null quando ela não deu XP (concluir de novo). */
export function planoDaComemoracao({ antes, depois, quests = [], metas = [], descobertas = [] }: MudancaDeXp): PlanoDaComemoracao | null {
  if (depois <= antes) return null;
  const premios: PremioDaComemoracao[] = [
    ...quests.map((quest) => ({ ...quest, tipo: "quest" as const, rotulo: "Quest completada" })),
    ...metas.map((meta) => ({ ...meta, tipo: "meta" as const, rotulo: "Meta completada" })),
  ];
  const dasRecompensas = [...premios, ...descobertas].reduce((soma, { xp }) => soma + xp, 0);
  return { antes, depois, acao: Math.max(0, depois - antes - dasRecompensas), premios, descobertas };
}

/**
 * Se a mudança deu mais do que o XP do próprio título: um nível, uma quest, uma meta, uma conquista ou um item do Perfil.
 * Na Busca, só aí a comemoração inteira aparece, para não parar quem adiciona vários (QL-03).
 */
export function deuMaisQueOXpDoTitulo(mudanca: MudancaDeXp): boolean {
  const plano = planoDaComemoracao(mudanca);
  if (plano === null) return false;
  return !!mudanca.itens?.length || plano.premios.length > 0 || plano.descobertas.length > 0 || calcularNivel(plano.depois) > calcularNivel(plano.antes);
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

/**
 * Duas gravações de uma ação só, numa cena só: o último episódio, que pode descobrir pela temporada,
 * e a conclusão da série (QL-06). A barra termina no total da segunda, e o ganho é o das duas, sem o
 * que outra aba deu no meio. A conquista que vale mais conduz, como o banco faz numa gravação só.
 */
export function juntarAsMudancas(primeira: MudancaDeXp | undefined, segunda: MudancaDeXp | undefined): MudancaDeXp | undefined {
  if (!segunda) return primeira;
  if (!primeira || primeira.depois <= primeira.antes) return segunda;
  return {
    antes: segunda.antes - (primeira.depois - primeira.antes),
    depois: segunda.depois,
    quests: [...(primeira.quests ?? []), ...(segunda.quests ?? [])],
    metas: [...(primeira.metas ?? []), ...(segunda.metas ?? [])],
    descobertas: [...(primeira.descobertas ?? []), ...(segunda.descobertas ?? [])].sort((a, b) => b.xp - a.xp),
    itens: [...(primeira.itens ?? []), ...(segunda.itens ?? [])],
  };
}
