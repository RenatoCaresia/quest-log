// A busca que junta as três fontes (QL-02, docs/features/ql-02-busca.feature).
import { intercalar } from "./intercalar";
import { tituloOriginalParaJogos } from "./jogos";
import { POR_FONTE, type Midia, type ResultadoDaBusca } from "./resultado";
import { podeBuscar, termoParaOpenLibrary } from "./termo";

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
export async function buscar(termo: string, fontes: Fontes): Promise<RespostaDaBusca> {
  if (!podeBuscar(termo)) return { resultados: [], foraDoAr: [] };
  // allSettled, e não all: uma fonte que falha não pode derrubar as outras.
  const respostas = await Promise.allSettled([
    fontes.filmes(termo),
    fontes.series(termo),
    fontes.jogos(termo),
    fontes.livros(termoParaOpenLibrary(termo)),
  ]);
  const midias: Midia[] = ["filme", "serie", "jogo", "livro"];
  const listas = respostas.map((resposta) => (resposta.status === "fulfilled" ? resposta.value : []));
  const original = tituloOriginalParaJogos(termo, [
    listas[0][0]?.tituloOriginal ?? listas[1][0]?.tituloOriginal ?? "",
  ]);
  if (original) {
    const extras = await fontes.jogos(original).catch(() => []);
    const jaVistos = new Set(listas[2].map((jogo) => jogo.id));
    listas[2] = [...listas[2], ...extras.filter((jogo) => !jaVistos.has(jogo.id))].slice(0, POR_FONTE);
  }
  return {
    resultados: intercalar(listas),
    foraDoAr: midias.filter((_, posicao) => respostas[posicao].status === "rejected"),
  };
}
