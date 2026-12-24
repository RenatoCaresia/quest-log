// O que a tela escreve sobre o XP (QL-05, docs/features/ql-05-xp-e-niveis.feature).
import { NOME_DA_RARIDADE, type ConquistaDeAgora } from "@/lib/conquistas/tela";
import { novoNoPerfil } from "@/domain/conta/itens";
import { mudancaDeNivel } from "@/domain/progressao/nivel";
import { xpDoItem, type EstadoDoItem } from "@/domain/progressao/xp";
import { textoDaQuestCompletada, type QuestCompletada } from "@/lib/quests/tela";
import { textoDaMetaCompletada, type MetaCompletada } from "@/lib/quests/tela-das-metas";
import type { MudancaDeXp } from "./servidor";

/**
 * O aviso depois de uma mudança no XP: o XP da ação, que entrou ou saiu (null quando ele veio todo
 * das recompensas); se mudou, o nível, contado com tudo; e as recompensas: as side quests e as metas
 * completadas (QL-07) e as conquistas descobertas (QL-06), cada uma com o seu XP.
 */
export type AvisoDeXp = {
  xp: string | null;
  nivel: string | null;
  recompensas: { texto: string; xp: string }[];
  /** "Novo no seu perfil: fundo Locadora", se a ação deu um item (QL-13). */
  novo?: string;
};

/**
 * O aviso de ir de um XP total a outro, com as quests, as metas e as conquistas que a mudança deu; null
 * quando o XP não mudou (trocar a nota).
 */
export function avisoDeXp(
  antes: number,
  depois: number,
  quests: readonly QuestCompletada[] = [],
  metas: readonly MetaCompletada[] = [],
  descobertas: readonly Pick<ConquistaDeAgora, "nome" | "raridade" | "xp">[] = [],
  itens: readonly string[] = [],
): AvisoDeXp | null {
  const diferenca = depois - antes;
  if (diferenca === 0) return null;
  const dasRecompensas = [...quests, ...metas, ...descobertas].reduce((soma, { xp }) => soma + xp, 0);
  const daAcao = diferenca - dasRecompensas;
  // O sinal de menos tipográfico (U+2212), que o leitor de tela lê como "menos".
  const sinal = daAcao > 0 ? "+" : "−";
  const mudanca = mudancaDeNivel(antes, depois);
  return {
    xp: daAcao === 0 ? null : `${sinal}${Math.abs(daAcao).toLocaleString("pt-BR")} XP`,
    nivel: mudanca && `Você ${mudanca.tipo === "subiu" ? "chegou" : "voltou"} ao nível ${mudanca.nivel}`,
    recompensas: [
      ...quests.map((quest) => ({ texto: textoDaQuestCompletada(quest.titulo), xp: `+${quest.xp.toLocaleString("pt-BR")} XP` })),
      ...metas.map((meta) => ({ texto: textoDaMetaCompletada(meta.titulo), xp: `+${meta.xp.toLocaleString("pt-BR")} XP` })),
      ...descobertas.map(({ nome, raridade, xp }) => ({
        texto: `Conquista desbloqueada: ${nome}, ${NOME_DA_RARIDADE[raridade].uma}`,
        xp: `+${xp.toLocaleString("pt-BR")} XP`,
      })),
    ],
    novo: novoNoPerfil(itens)?.texto,
  };
}

/**
 * O aviso numa frase só, para o leitor de tela ouvir o mesmo que aparece: "+500 XP, Você
 * chegou ao nível 2, Quest completada: Concluir 2 filmes em 7 dias, +500 XP".
 */
export function frasesDoAviso(aviso: AvisoDeXp): string {
  const recompensas = aviso.recompensas.map(({ texto, xp }) => `${texto}, ${xp}`);
  return [aviso.xp, aviso.nivel, ...recompensas, aviso.novo].filter(Boolean).join(", ");
}

/** De quanto a quanto o XP foi, e o de cada recompensa: tudo o que a soma precisa saber. */
type XpDaAcao = Pick<MudancaDeXp, "antes" | "depois"> & Partial<Record<"quests" | "metas" | "descobertas", readonly { xp: number }[]>>;

/** O que deu o XP da ação: concluir o item, ou a primeira nota. */
type DeQue = EstadoDoItem["midia"] | "nota";

const DO_QUE: Record<DeQue, string> = { nota: "da nota", filme: "do filme", serie: "da série", livro: "do livro", jogo: "do jogo" };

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
  const partes = [`${xp(doItem)} ${DO_QUE[item.midia]}`];
  if (quests.length === 1) partes.push(`${xp(dasQuests)} da quest "${quests[0].titulo}"`);
  if (quests.length > 1) partes.push(`${xp(dasQuests)} de ${quests.length} quests`);
  if (meta) partes.push(`${xp(meta.xp)} da meta "${meta.titulo}"`);
  const total = doItem + dasQuests + (meta?.xp ?? 0);
  if (partes.length === 1) return `Desmarcar a conclusão tira ${xp(total)} XP.`;
  return `Desmarcar a conclusão tira ${xp(total)} XP: ${enumerar(partes)}.`;
}

/** "500 do filme, 250 da quest e 1.000 da conquista". */
const enumerar = (partes: string[]) => `${partes.slice(0, -1).join(", ")} e ${partes.at(-1)}`;

/**
 * De onde veio o XP de uma ação que descobriu uma conquista, e quanto deu tudo junto, para a telinha
 * (QL-06): "500 do filme e 5.000 da conquista", "+5.500 XP". null quando ele veio só da conquista,
 * que já mostra o número dela.
 */
export function somaDaAcao({ antes, depois, quests = [], metas = [], descobertas = [] }: XpDaAcao, deQue: DeQue): { parcelas: string; total: string } | null {
  const somar = (recompensas: readonly { xp: number }[]) => recompensas.reduce((soma, { xp }) => soma + xp, 0);
  const parcelas = [
    { xp: depois - antes - somar([...quests, ...metas, ...descobertas]), deOnde: DO_QUE[deQue] },
    { xp: somar(quests), deOnde: quests.length === 1 ? "da quest" : "das quests" },
    { xp: somar(metas), deOnde: metas.length === 1 ? "da meta" : "das metas" },
    { xp: somar(descobertas), deOnde: descobertas.length === 1 ? "da conquista" : "das conquistas" },
  ]
    .filter(({ xp }) => xp > 0)
    .map(({ xp, deOnde }) => `${xp.toLocaleString("pt-BR")} ${deOnde}`);
  return parcelas.length > 1 ? { parcelas: enumerar(parcelas), total: `+${(depois - antes).toLocaleString("pt-BR")} XP` } : null;
}
