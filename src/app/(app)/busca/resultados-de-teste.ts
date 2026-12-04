import type { RespostaDaBusca } from "@/lib/busca/buscar";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";

// Resultados prontos para os testes de componente da busca.

export function resultado(
  id: string,
  midia: Midia,
  titulo: string,
  extra: Partial<ResultadoDaBusca> = {},
): ResultadoDaBusca {
  return { id, midia, titulo, tituloOriginal: null, ano: null, autoria: null, capa: null, nota: null, ...extra };
}

/** Uma busca por "duna", já intercalada como o servidor manda. */
export const BUSCA_DUNA: RespostaDaBusca = {
  resultados: [
    resultado("tmdb-filme-438631", "filme", "Duna", { ano: 2021, nota: 3.9 }),
    resultado("tmdb-serie-90228", "serie", "Duna: A Profecia", { ano: 2024 }),
    resultado("ol-OL893415W", "livro", "Duna", { autoria: "Frank Herbert", ano: 1965, nota: 4.3 }),
    resultado("ol-OL893526W", "livro", "O Messias de Duna", { autoria: "Frank Herbert", ano: 1969, nota: 3.9 }),
  ],
  foraDoAr: [],
};

/** Uma busca com mais resultados do que cabem no painel do computador (12). */
export const BUSCA_COM_14: RespostaDaBusca = {
  resultados: Array.from({ length: 14 }, (_, posicao) => resultado(`f${posicao + 1}`, "filme", `Filme ${posicao + 1}`)),
  foraDoAr: [],
};
