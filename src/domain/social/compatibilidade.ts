// Quanto o meu gosto combina com o de um amigo (QL-14, docs/features/ql-14-compatibilidade.feature).
import type { Midia } from "@/lib/busca/resultado";

/** As notas dos dois para a mesma obra, de 1 a 10, em meias estrelas. */
export type ParDeNotas = { minha: number; dele: number };

export type Resultado =
  | { tipo: "combinam"; porcentagem: number }
  | { tipo: "opostos" }
  | { tipo: "mesma-nota" }
  | { tipo: "faltam"; quantos: number };

export type Comparacao = { emComum: number; parecidas: number; resultado: Resultado };

/** Com menos títulos, a conta engana: 5 notas sorteadas já passam de 50% em 39% das vezes. */
export const MINIMO_EM_COMUM = 10;

/** De -20% a 0, a diferença é acaso, e aparece como 0%. */
const OPOSTOS_ABAIXO_DE = -20;

/** Meia estrela. */
const DIFERENCA_PARECIDA = 1;

export function combinar(correlacao: number): Resultado {
  const porcentagem = Math.round(correlacao * 100);
  return porcentagem < OPOSTOS_ABAIXO_DE ? { tipo: "opostos" } : { tipo: "combinam", porcentagem: Math.max(0, porcentagem) };
}

export function notasParecidas({ minha, dele }: ParDeNotas): boolean {
  return Math.abs(minha - dele) <= DIFERENCA_PARECIDA;
}

export function compararNotas(pares: ParDeNotas[]): Comparacao {
  return { emComum: pares.length, parecidas: pares.filter(notasParecidas).length, resultado: resultadoDe(pares) };
}

function resultadoDe(pares: ParDeNotas[]): Resultado {
  if (pares.length < MINIMO_EM_COMUM) return { tipo: "faltam", quantos: MINIMO_EM_COMUM - pares.length };
  const correlacao = correlacaoDe(pares);
  return correlacao === null ? { tipo: "mesma-nota" } : combinar(correlacao);
}

/**
 * A correlação de Pearson, a mesma ideia da afinidade do MyAnimeList: 1 quando as notas sobem e descem juntas, -1
 * quando uma sobe e a outra desce. Sem ela (null) quando um dos dois deu a mesma nota a tudo, porque a conta dividiria
 * por zero. As somas são de inteiros, então esse zero é exato.
 */
function correlacaoDe(pares: ParDeNotas[]): number | null {
  const soma = (valor: (par: ParDeNotas) => number) => pares.reduce((total, par) => total + valor(par), 0);
  const [minhas, dele] = [soma((par) => par.minha), soma((par) => par.dele)];
  const juntas = pares.length * soma((par) => par.minha * par.dele) - minhas * dele;
  const daMinha = pares.length * soma((par) => par.minha ** 2) - minhas ** 2;
  const daDele = pares.length * soma((par) => par.dele ** 2) - dele ** 2;
  return daMinha && daDele ? juntas / Math.sqrt(daMinha * daDele) : null;
}

/** A geral junta todas as notas numa conta só: não é a média das quatro mídias. */
export function compararPorMidia(titulos: (ParDeNotas & { midia: Midia })[]): { geral: Comparacao; porMidia: Record<Midia, Comparacao> } {
  const so = (midia: Midia) => compararNotas(titulos.filter((titulo) => titulo.midia === midia));
  return { geral: compararNotas(titulos), porMidia: { filme: so("filme"), serie: so("serie"), jogo: so("jogo"), livro: so("livro") } };
}

/** Primeiro, o que os dois mais gostaram. Na mesma soma, as notas mais próximas; depois, a ordem alfabética. */
export function naOrdemDoGosto<Titulo extends ParDeNotas & { titulo: string }>(titulos: Titulo[]): Titulo[] {
  const diferenca = ({ minha, dele }: ParDeNotas) => Math.abs(minha - dele);
  return [...titulos].sort(
    (a, b) => b.minha + b.dele - (a.minha + a.dele) || diferenca(a) - diferenca(b) || a.titulo.localeCompare(b.titulo, "pt-BR"),
  );
}
