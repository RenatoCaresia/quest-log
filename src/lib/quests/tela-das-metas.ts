// O que a tela de Quests escreve sobre as metas anuais (QL-07, docs/features/ql-07-quests-e-metas.feature).
// As regras (o que conta, o estado, a recompensa e os anos) estão em src/domain/quests/metas.ts.
import { dataDoDia, diaNoFuso, type Relogio } from "@/domain/datas";
import {
  anosDaNovaMeta,
  concluidosNoAno,
  periodoDoAno,
  QUANTIDADE_DA_META,
  recompensaDaMeta,
  type AndamentoDaMeta,
  type NovaMeta,
  type ProblemaDaNovaMeta,
} from "@/domain/quests/metas";
import type { ItemParaQuests } from "@/domain/quests/side-quests";
import type { Midia } from "@/lib/busca/resultado";
import { prazoDaAtiva, xp, type QuestCompletada } from "./tela";

/** Uma meta anual de quem entrou, com o andamento de agora. */
export type MetaDeQuemEntrou = {
  id: string;
  midia: Midia;
  ano: number;
  quantidade: number;
  terminaEm: string;
  andamento: AndamentoDaMeta;
};

/** Uma meta que uma mudança no backlog completou, com a recompensa, para o aviso de XP. */
export type MetaCompletada = QuestCompletada;

/** As mídias das metas, na ordem dos lugares de cada ano. */
export const MIDIAS_DAS_METAS: readonly Midia[] = ["filme", "serie", "livro", "jogo"];

const NOMES: Record<Midia, [string, string]> = {
  filme: ["filme", "filmes"],
  serie: ["série", "séries"],
  livro: ["livro", "livros"],
  jogo: ["jogo", "jogos"],
};

/** O verbo de cada mídia: "Ler 24 livros", e "Você já leu 5 livros". */
const VERBOS: Record<Midia, { fazer: string; fez: string }> = {
  filme: { fazer: "Assistir", fez: "assistiu" },
  serie: { fazer: "Assistir", fez: "assistiu" },
  livro: { fazer: "Ler", fez: "leu" },
  jogo: { fazer: "Jogar", fez: "jogou" },
};

const SELOS = { ativa: "Ativa", completada: "Completada", falhou: "Falhou" } as const;

function quantosItens(quantidade: number, midia: Midia): string {
  const [um, varios] = NOMES[midia];
  return `${quantidade} ${quantidade === 1 ? um : varios}`;
}

/** "Assistir 30 filmes", "Ler 24 livros", "Jogar 1 jogo". */
export function tituloDaMeta({ midia, quantidade }: Pick<NovaMeta, "midia" | "quantidade">): string {
  return `${VERBOS[midia].fazer} ${quantosItens(quantidade, midia)}`;
}

/** "Livros", o nome do lugar de cada mídia. */
export function nomeDoLugar(midia: Midia): string {
  const plural = NOMES[midia][1];
  return plural.charAt(0).toUpperCase() + plural.slice(1);
}

/** "Metas anuais · 2026", o título de cada ano. */
export function tituloDoAno(ano: number): string {
  return `Metas anuais · ${ano}`;
}

/** O id do título de cada ano: depois de criar ou apagar, o foco vai para ele. */
export function idDoTituloDoAno(ano: number): string {
  return `titulo-das-metas-de-${ano}`;
}

/** O endereço que já chega com a janela de uma nova meta aberta: "criar-meta-livro-2027". */
export function ancoraDaNovaMeta(midia: Midia, ano: number): string {
  return `criar-meta-${midia}-${ano}`;
}

/** Uma meta na tela: o que se vê no cartão e a frase que o leitor de tela ouve depois do título. */
export type CartaoDaMeta = {
  id: string;
  midia: Midia;
  titulo: string;
  estado: "ativa" | "completada" | "falhou";
  selo: string;
  placar: string;
  /** Quanto da barra está cheio, de 0 a 1: cheia na completada, mesmo em "31 / 30". */
  fracao: number;
  prazo: string;
  /** Só na ativa, embaixo da contagem: "até 31 de dezembro". */
  ate: string | null;
  recompensa: string;
  /** Só na meta de livros: "1.830 páginas lidas" no ano dela. */
  paginas: string | null;
  /** "ativa, 5 de 24, faltam 21 dias, até 31 de dezembro, recompensa de 18.000 XP, 1.830 páginas lidas". */
  andamentoFalado: string;
};

/** O lugar de uma mídia num ano: a meta, ou o que a nova meta precisa saber para ser criada. */
export type LugarDaMeta =
  | { midia: Midia; meta: CartaoDaMeta }
  | { midia: Midia; meta: null; concluidos: number; dica: string };

/** Um ano na tela: os quatro lugares, no ano em que dá para criar, ou só as metas que existiram. */
export type AnoDasMetas = { ano: number; titulo: string; lugares: LugarDaMeta[] };

/**
 * As metas na tela, ano por ano: primeiro o de hoje e, em dezembro, o seguinte, com os quatro
 * lugares; embaixo, os anos passados que tiveram meta, do mais novo ao mais antigo, só com as
 * metas (decidido em 11/12/2026). As páginas lidas vêm por ano, para a meta de livros.
 */
export function metasNaTela(
  metas: readonly MetaDeQuemEntrou[],
  itens: readonly ItemParaQuests[],
  paginasPorAno: ReadonlyMap<number, number>,
  relogio: Relogio,
): AnoDasMetas[] {
  const abertos = anosDaNovaMeta(relogio);
  const outros = [...new Set(metas.map((meta) => meta.ano))].filter((ano) => !abertos.includes(ano)).sort((a, b) => b - a);
  const cartaoDe = (meta: MetaDeQuemEntrou) => cartao(meta, paginasPorAno.get(meta.ano) ?? 0, relogio);
  return [
    ...abertos.map((ano) => ({
      ano,
      titulo: tituloDoAno(ano),
      lugares: MIDIAS_DAS_METAS.map((midia): LugarDaMeta => {
        const meta = metas.find((uma) => uma.ano === ano && uma.midia === midia);
        if (meta) return { midia, meta: cartaoDe(meta) };
        const concluidos = concluidosNoAno({ midia, ...periodoDoAno(ano, relogio.fuso) }, itens);
        return { midia, meta: null, concluidos, dica: dicaDaNovaMeta(midia, ano, concluidos) };
      }),
    })),
    ...outros.map((ano) => ({
      ano,
      titulo: tituloDoAno(ano),
      lugares: MIDIAS_DAS_METAS.flatMap((midia) => {
        const meta = metas.find((uma) => uma.ano === ano && uma.midia === midia);
        return meta ? [{ midia, meta: cartaoDe(meta) }] : [];
      }),
    })),
  ];
}

function cartao(meta: MetaDeQuemEntrou, paginasNoAno: number, relogio: Relogio): CartaoDaMeta {
  const { andamento } = meta;
  const { atual, meta: pedidos } = andamento.placar;
  const paginas = meta.midia === "livro" ? paginasLidas(paginasNoAno) : null;
  const base = {
    id: meta.id,
    midia: meta.midia,
    titulo: tituloDaMeta(meta),
    estado: andamento.estado,
    selo: SELOS[andamento.estado],
    placar: `${atual} / ${pedidos}`,
    fracao: Math.min(atual / pedidos, 1),
    paginas,
    ate: null,
  };
  const comPaginas = paginas === null ? "" : `, ${paginas}`;
  // O último dia é 31 de dezembro, o que acaba no instante do fim do ano.
  const ultimoDia = diaNoFuso(new Date(Date.parse(meta.terminaEm) - 1), relogio.fuso);
  if (andamento.estado === "completada") {
    const dia = dataDoDia(diaNoFuso(new Date(andamento.completadaEm ?? meta.terminaEm), relogio.fuso), relogio);
    const recebidos = `${xp(andamento.recompensa)} recebidos`;
    return {
      ...base,
      prazo: `Completada em ${dia}`,
      recompensa: `+${recebidos}`,
      andamentoFalado: `completada, ${atual} de ${pedidos}, em ${dia}, ${recebidos}${comPaginas}`,
    };
  }
  if (andamento.estado === "falhou") {
    const dia = dataDoDia(ultimoDia, relogio);
    return {
      ...base,
      prazo: `Terminou em ${dia} · você não perdeu XP`,
      recompensa: "Sem recompensa",
      andamentoFalado: `falhou, ${atual} de ${pedidos}, terminou em ${dia}, você não perdeu XP, sem recompensa${comPaginas}`,
    };
  }
  const prazo = prazoDaAtiva(ultimoDia, relogio);
  return {
    ...base,
    prazo: prazo.escrito,
    ate: prazo.ate,
    recompensa: `+${xp(andamento.recompensa)}`,
    andamentoFalado: `ativa, ${atual} de ${pedidos}, ${prazo.falado}, recompensa de ${xp(andamento.recompensa)}${comPaginas}`,
  };
}

/** "1.830 páginas lidas", "1 página lida". */
export function paginasLidas(paginas: number): string {
  return paginas === 1 ? "1 página lida" : `${paginas.toLocaleString("pt-BR")} páginas lidas`;
}

/**
 * O que a nova meta precisa pedir, antes de a pessoa digitar: "De 1 a 100 livros." ou, com livros
 * já lidos no ano, "Você já leu 5 livros em 2026. A meta vai de 6 a 100." Com 100 ou mais, não
 * cabe meta dessa mídia no ano.
 */
export function dicaDaNovaMeta(midia: Midia, ano: number, concluidos: number): string {
  const { minima, maxima } = QUANTIDADE_DA_META;
  if (concluidos === 0) return `De ${minima} a ${maxima} ${NOMES[midia][1]}.`;
  const jaFez = `Você já ${VERBOS[midia].fez} ${quantosItens(concluidos, midia)} em ${ano}`;
  if (concluidos >= maxima) return `${jaFez}, e a meta vai até ${maxima}: não cabe meta de ${NOMES[midia][1]} nesse ano.`;
  if (concluidos + 1 === maxima) return `${jaFez}. A meta precisa ser de ${maxima}.`;
  return `${jaFez}. A meta vai de ${concluidos + 1} a ${maxima}.`;
}

/** "Recompensa: +18.000 XP". */
export function recompensaDaNovaMetaNaTela(nova: Pick<NovaMeta, "midia" | "quantidade">): string {
  return `Recompensa: +${xp(recompensaDaMeta(nova))}`;
}

/** Até quando vai uma meta: "Vai até 31 de dezembro, às 23:59", com o ano quando não é o de agora. */
export function fimDaNovaMeta(ano: number, relogio: Relogio): string {
  return `Vai até ${dataDoDia(`${ano}-12-31`, relogio)}, às 23:59`;
}

/**
 * Por que a meta não pôde ser criada, como a tela explica. Pedir mais diz quanto a pessoa já
 * concluiu: "Você já assistiu 5 filmes em 2026: a meta precisa pedir mais."
 */
export function mensagemDoProblemaDaMeta(problema: ProblemaDaNovaMeta, nova: NovaMeta, concluidos: number): string {
  switch (problema) {
    case "quantidade":
      return `A meta vai de ${QUANTIDADE_DA_META.minima} a ${QUANTIDADE_DA_META.maxima}.`;
    case "pedir-mais":
      return `Você já ${VERBOS[nova.midia].fez} ${quantosItens(concluidos, nova.midia)} em ${nova.ano}: a meta precisa pedir mais.`;
    case "ja-existe":
      return `Você já tem a meta de ${NOMES[nova.midia][1]} de ${nova.ano}.`;
    case "ano":
      return "Dá para criar a meta do ano de hoje e, em dezembro, a do ano seguinte.";
  }
}

/** Quando o banco não responde, nada muda, e a tela diz isso. */
export const ERRO_DE_CRIAR_META = "Não deu para criar a meta agora. Tente de novo.";
export const ERRO_DE_APAGAR_META = "Não deu para apagar a meta agora. Tente de novo.";

/** "Meta completada: Assistir 30 filmes", no aviso de XP. */
export function textoDaMetaCompletada(titulo: string): string {
  return `Meta completada: ${titulo}`;
}
