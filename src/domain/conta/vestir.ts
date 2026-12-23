// O que veste o cartão de identidade (QL-13): os itens livres, que são de todos, e os que se ganham, em itens.ts. O
// banco só deixa usar um que a pessoa ganhou. Um item novo entra também na regra da coluna, em public.contas.
import { tituloDoNivel } from "../progressao/nivel";
import { ehItemAGanhar, ITENS_A_GANHAR, type ItemAGanhar } from "./itens";

export const FUNDOS = ["fita", "telhados"] as const;
export const MOLDURAS = ["simples", "quatro-cores"] as const;

export type Fundo = (typeof FUNDOS)[number] | ItemAGanhar<"fundo">;
export type Moldura = (typeof MOLDURAS)[number] | ItemAGanhar<"moldura">;
export type Titulo = ItemAGanhar<"titulo">;

/** O fundo do cartão: o que a pessoa escolheu ou, sem escolha, a fita virgem. */
export function fundoDaConta(valor: unknown): Fundo {
  return ehItemAGanhar("fundo", valor) ? valor : (FUNDOS.find((fundo) => fundo === valor) ?? "fita");
}

/** A moldura do avatar: a que a pessoa escolheu ou, sem escolha, a simples. */
export function molduraDaConta(valor: unknown): Moldura {
  return ehItemAGanhar("moldura", valor) ? valor : (MOLDURAS.find((moldura) => moldura === valor) ?? "simples");
}

/** O título que a pessoa escolheu, ou null para o do nível. */
export function tituloDaConta(valor: unknown): Titulo | null {
  return ehItemAGanhar("titulo", valor) ? valor : null;
}

/** O que o cartão diz ao lado do nível. O nível em si não muda com o título. */
export function tituloDoCartao(titulo: Titulo | null, nivel: number): string {
  return ITENS_A_GANHAR.find((item) => item.parte === "titulo" && item.id === titulo)?.nome ?? tituloDoNivel(nivel);
}
