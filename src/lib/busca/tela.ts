// O que a tela da busca escreve sobre os resultados (QL-02, docs/features/ql-02-busca.feature).
import type { Midia, ResultadoDaBusca } from "./resultado";

/** A nota no selo redondo da capa: "4,3", ou "sem nota" com menos de 5 avaliações. */
export function notaNaCapa(nota: number | null): string {
  if (nota === null) return "sem nota";
  return nota.toLocaleString("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

/** A linha embaixo do título: autor ou estúdio e o ano, com o que a fonte informar. */
export function detalheDaCapa({ autoria, ano }: Pick<ResultadoDaBusca, "autoria" | "ano">): string {
  return [autoria, ano].filter((parte) => parte !== null).join(" · ");
}

/** As mídias por extenso, para os avisos: "filmes e séries", "jogos". */
export function midiasPorExtenso(_midias: readonly Midia[]): string {
  return "";
}
