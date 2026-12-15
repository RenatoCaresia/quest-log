// O que a tela de Quests escreve sobre as side quests (QL-07, docs/features/ql-07-quests-e-metas.feature).
// As regras (o que conta, o estado e a recompensa) estão em src/domain/quests/side-quests.ts.
import type { Relogio } from "@/domain/backlog/texto-do-status";
import { xpDeConcluir } from "@/domain/progressao/xp";
import {
  diaNoFuso,
  diasQueFaltam,
  QUESTS_ATIVAS_NO_MAXIMO,
  recompensaDaNovaQuest,
  ultimoDiaDeUmaNovaQuest,
  type AndamentoDaQuest,
  type NovaSideQuest,
  type ProblemaDaNovaQuest,
} from "@/domain/quests/side-quests";
import { SEM_FILTROS } from "@/domain/backlog/filtros";
import { consultaDosFiltros } from "@/lib/backlog/filtros-no-endereco";
import type { Midia } from "@/lib/busca/resultado";

/** Uma side quest de quem entrou, com o andamento de agora. */
export type QuestDeQuemEntrou = {
  id: string;
  midia: Midia | null;
  quantidade: number;
  dias: number;
  terminaEm: string;
  andamento: AndamentoDaQuest;
};

/** Uma quest que uma mudança no backlog completou, com a recompensa, para o aviso de XP. */
export type QuestCompletada = { titulo: string; xp: number };

/** Uma quest na tela: o que se vê no cartão e a frase que o leitor de tela ouve depois do título. */
export type CartaoDaQuest = {
  id: string;
  titulo: string;
  midia: Midia | null;
  estado: "ativa" | "completada" | "falhou";
  selo: string;
  placar: string;
  /** Quanto da barra está cheio, de 0 a 1. */
  fracao: number;
  prazo: string;
  /** Só na ativa, embaixo da contagem: "até 8 de janeiro de 2027". */
  ate: string | null;
  recompensa: string;
  /** "ativa, 1 de 3, faltam 29 dias, até 8 de janeiro de 2027, recompensa de 3.000 XP". */
  andamentoFalado: string;
};

const NOMES: Record<Midia | "qualquer", [string, string]> = {
  filme: ["filme", "filmes"],
  serie: ["série", "séries"],
  livro: ["livro", "livros"],
  jogo: ["jogo", "jogos"],
  qualquer: ["item", "itens"],
};

const SELOS = { ativa: "Ativa", completada: "Completada", falhou: "Falhou" } as const;

export const xp = (valor: number) => `${valor.toLocaleString("pt-BR")} XP`;

/** "Concluir 3 jogos em 30 dias"; com qualquer mídia, "Concluir 3 itens em 30 dias". */
export function tituloDaQuest({ midia, quantidade, dias }: NovaSideQuest): string {
  const [um, varios] = NOMES[midia ?? "qualquer"];
  return `Concluir ${quantidade} ${quantidade === 1 ? um : varios} em ${dias} ${dias === 1 ? "dia" : "dias"}`;
}

/** O id do título da lista de quests: depois de desistir, a quest sai da tela, e o foco vai para ele. */
export const ID_DO_TITULO_DAS_QUESTS = "titulo-das-side-quests";

/** "Side quests · 2 de 3 ativas". */
export function cabecalhoDasQuests(ativas: number): string {
  return `Side quests · ${ativas} de ${QUESTS_ATIVAS_NO_MAXIMO} ativas`;
}

/** O histórico das quests que terminaram, recolhido. O "Ver em Quests" do aviso de XP o abre. */
export const ID_DO_HISTORICO = "historico";

/** "Histórico · 8 encerradas". */
export function tituloDoHistorico(quantas: number): string {
  return `Histórico · ${quantas} ${quantas === 1 ? "encerrada" : "encerradas"}`;
}

const ESCOLHER: Record<Midia, string> = { filme: "Escolher um filme", serie: "Escolher uma série", livro: "Escolher um livro", jogo: "Escolher um jogo" };

/** O próximo passo de uma quest ativa: o Backlog, com o que a pessoa quer ver, ler ou jogar da mídia dela. */
export function escolherParaAQuest(midia: Midia | null): { texto: string; href: string } {
  return {
    texto: midia === null ? "Escolher no Backlog" : ESCOLHER[midia],
    href: `/backlog${consultaDosFiltros({ ...SEM_FILTROS, midia, status: "quero" })}`,
  };
}

/**
 * As quests na tela: as ativas em cima, do prazo mais perto para o mais longe, e embaixo as que
 * terminaram, da mais recente para a mais antiga. A desistida sai da tela.
 */
export function questsNaTela(quests: readonly QuestDeQuemEntrou[], relogio: Relogio): { ativas: CartaoDaQuest[]; terminadas: CartaoDaQuest[] } {
  const naTela = quests.filter((quest) => quest.andamento.estado !== "desistida");
  const fim = (quest: QuestDeQuemEntrou) => Date.parse(quest.andamento.completadaEm ?? quest.terminaEm);
  const ativas = naTela.filter((quest) => quest.andamento.estado === "ativa").sort((a, b) => Date.parse(a.terminaEm) - Date.parse(b.terminaEm));
  const terminadas = naTela.filter((quest) => quest.andamento.estado !== "ativa").sort((a, b) => fim(b) - fim(a));
  return { ativas: ativas.map((quest) => cartao(quest, relogio)), terminadas: terminadas.map((quest) => cartao(quest, relogio)) };
}

function cartao(quest: QuestDeQuemEntrou, relogio: Relogio): CartaoDaQuest {
  const { andamento } = quest;
  const estado = andamento.estado === "desistida" ? "falhou" : andamento.estado;
  const { atual, meta } = andamento.placar;
  const base = {
    id: quest.id,
    titulo: tituloDaQuest(quest),
    midia: quest.midia,
    estado,
    selo: SELOS[estado],
    placar: `${atual} / ${meta}`,
    fracao: atual / meta,
    ate: null,
  };
  // O último dia é o que acaba no instante do fim do prazo.
  const ultimoDia = diaNoFuso(new Date(Date.parse(quest.terminaEm) - 1), relogio.fuso);
  if (estado === "completada") {
    const dia = dataDoDia(diaNoFuso(new Date(andamento.completadaEm ?? quest.terminaEm), relogio.fuso), relogio);
    const recebidos = `${xp(andamento.recompensa ?? 0)} recebidos`;
    return { ...base, prazo: `Completada em ${dia}`, recompensa: `+${recebidos}`, andamentoFalado: `completada, ${atual} de ${meta}, em ${dia}, ${recebidos}` };
  }
  if (estado === "falhou") {
    const dia = dataDoDia(ultimoDia, relogio);
    return {
      ...base,
      prazo: `Terminou em ${dia} · você não perdeu XP`,
      recompensa: "Sem recompensa",
      andamentoFalado: `falhou, ${atual} de ${meta}, terminou em ${dia}, você não perdeu XP, sem recompensa`,
    };
  }
  const prazo = prazoDaAtiva(ultimoDia, relogio);
  const recompensa = andamento.recompensa === null ? "Recompensa a calcular" : `+${xp(andamento.recompensa)}`;
  const recompensaFalada = andamento.recompensa === null ? "recompensa a calcular" : `recompensa de ${xp(andamento.recompensa)}`;
  return { ...base, prazo: prazo.escrito, ate: prazo.ate, recompensa, andamentoFalado: `ativa, ${atual} de ${meta}, ${prazo.falado}, ${recompensaFalada}` };
}

/** "Recompensa: +3.000 XP"; com qualquer mídia, "Recompensa: a calcular". */
export function recompensaDaNovaQuestNaTela(nova: Pick<NovaSideQuest, "midia" | "quantidade">): string {
  const recompensa = recompensaDaNovaQuest(nova);
  return `Recompensa: ${recompensa === null ? "a calcular" : `+${xp(recompensa)}`}`;
}

/** De onde vem a recompensa: "Metade do XP dos itens pedidos: 3 × 2.000 ÷ 2." */
export function explicacaoDaRecompensa({ midia, quantidade }: Pick<NovaSideQuest, "midia" | "quantidade">): string {
  if (midia === null) return "Metade da soma do XP dos itens que contarem, quando a quest for completada.";
  return `Metade do XP dos itens pedidos: ${quantidade} × ${xpDeConcluir(midia).toLocaleString("pt-BR")} ÷ 2.`;
}

/** Até quando vai uma quest criada agora: "Vai até 8 de janeiro de 2027, às 23:59". */
export function fimDaNovaQuest(relogio: Relogio, dias: number): string {
  const ultimo = ultimoDiaDeUmaNovaQuest(relogio, dias);
  const hoje = ultimo === diaNoFuso(relogio.agora, relogio.fuso) ? "hoje, " : "";
  return `Vai até ${hoje}${dataDoDia(ultimo, relogio)}, às 23:59`;
}

/** Por que a quest não pôde ser criada, como a tela explica. */
export const MENSAGEM_DO_PROBLEMA: Record<ProblemaDaNovaQuest, string> = {
  quantidade: "A quantidade vai de 1 a 10.",
  prazo: "O prazo vai de 1 a 90 dias.",
  limite: "Você já tem 3 quests ativas. Complete ou desista de uma para criar outra.",
};

/** Quando o banco não responde, nada muda, e a tela diz isso. */
export const ERRO_DE_CRIAR = "Não deu para criar a quest agora. Tente de novo.";
export const ERRO_DE_DESISTIR = "Não deu para desistir da quest agora. Tente de novo.";

/** "Quest completada: Concluir 3 jogos em 30 dias", no aviso de XP. */
export function textoDaQuestCompletada(titulo: string): string {
  return `Quest completada: ${titulo}`;
}

/** Para onde vai o "Ver em Quests" do aviso: com uma quest completada, o histórico abre; a meta já está à vista. */
export function ondeVerOQueCompletou(textos: readonly string[]): string {
  return textos.some((texto) => texto.startsWith(textoDaQuestCompletada(""))) ? `/quests#${ID_DO_HISTORICO}` : "/quests";
}

/** "8 de janeiro", de um dia como "2027-01-08", com o ano só quando não é o de agora; "1º de" no dia 1. */
export function dataDoDia(dia: string, relogio: Relogio): string {
  const anoDeAgora = diaNoFuso(relogio.agora, relogio.fuso).slice(0, 4);
  return new Intl.DateTimeFormat("pt-BR", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    ...(dia.slice(0, 4) === anoDeAgora ? {} : { year: "numeric" }),
  })
    .format(new Date(`${dia}T12:00:00Z`))
    .replace(/^1 de/, "1º de");
}

/**
 * O prazo de uma quest ou de uma meta ativa, sem contar hoje (decidido em 15/12/2026):
 * "Faltam 29 dias", com "até 8 de janeiro de 2027" embaixo, e, no último dia, "Termina hoje" e
 * "às 23:59". O leitor de tela ouve os dois juntos.
 */
export function prazoDaAtiva(ultimoDia: string, relogio: Relogio): { escrito: string; ate: string; falado: string } {
  const dias = diasQueFaltam(relogio, ultimoDia);
  const escrito = dias === 0 ? "Termina hoje" : dias === 1 ? "Falta 1 dia" : `Faltam ${dias} dias`;
  const ate = dias === 0 ? "às 23:59" : `até ${dataDoDia(ultimoDia, relogio)}`;
  return { escrito, ate, falado: `${escrito.toLowerCase()}, ${ate}` };
}
