// A busca que junta as três fontes (QL-02, docs/features/ql-02-busca.feature).
import type { Midia, ResultadoDaBusca } from "./resultado";

/** Uma fonte recebe o termo e devolve os resultados já no formato único, ou falha. */
export type FonteDaBusca = (termo: string) => Promise<ResultadoDaBusca[]>;

export type Fontes = { filmes: FonteDaBusca; series: FonteDaBusca; jogos: FonteDaBusca; livros: FonteDaBusca };

export type RespostaDaBusca = {
  resultados: ResultadoDaBusca[];
  /** As mídias cuja fonte falhou ou demorou demais, para o aviso e o filtro "fora do ar". */
  foraDoAr: Midia[];
};

/**
 * Busca nas fontes em paralelo e junta tudo. As fontes chegam de fora (injeção de
 * dependência): no app são as APIs de verdade; nos testes, fontes de mentira.
 */
export async function buscar(_termo: string, _fontes: Fontes): Promise<RespostaDaBusca> {
  return { resultados: [], foraDoAr: [] };
}
