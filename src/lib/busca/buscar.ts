// A busca que junta as três fontes (QL-02, docs/features/ql-02-busca.feature).
import type { StatusDoItem } from "@/domain/backlog/status";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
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
  /** O que já está no backlog de quem buscou, pelo id do resultado (a rota preenche; QL-03). */
  noBacklog?: Record<string, StatusDoItem>;
  /** Onde a pessoa parou nos livros e nas séries dela, para a prévia do computador (15/12/2026). */
  progressos?: Record<string, ProgressoDoItem>;
};

/**
 * Busca nas fontes em paralelo e junta tudo. As fontes chegam de fora (injeção de
 * dependência): no app são as APIs de verdade; nos testes, fontes de mentira.
 */
export async function buscar(termo: string, fontes: Fontes): Promise<RespostaDaBusca> {
  if (!podeBuscar(termo)) return { resultados: [], foraDoAr: [] };

  // Todos os pedidos saem juntos.
  const filmes = fontes.filmes(termo);
  const series = fontes.series(termo);
  const jogos = fontes.jogos(termo);
  const livros = fontes.livros(termoParaOpenLibrary(termo));
  // O pedido a mais de jogos sai assim que filmes e séries respondem, sem esperar os livros.
  const jogosPeloOriginal = buscarJogosPeloOriginal(termo, filmes, series, fontes.jogos);

  // allSettled, e não all: uma fonte que falha não pode derrubar as outras.
  const respostas = await Promise.allSettled([filmes, series, jogos, livros]);
  const [listaDeFilmes, listaDeSeries, listaDeJogos, listaDeLivros] = respostas.map(valorOuNada);
  return {
    resultados: intercalar([
      listaDeFilmes,
      listaDeSeries,
      juntarJogos(listaDeJogos, await jogosPeloOriginal),
      listaDeLivros,
    ]),
    foraDoAr: MIDIAS.filter((_, posicao) => respostas[posicao].status === "rejected"),
  };
}

/** Na mesma ordem dos pedidos: filmes, séries, jogos e livros. */
const MIDIAS: readonly Midia[] = ["filme", "serie", "jogo", "livro"];

function valorOuNada(resposta: PromiseSettledResult<ResultadoDaBusca[]>): ResultadoDaBusca[] {
  return resposta.status === "fulfilled" ? resposta.value : [];
}

/**
 * O IGDB guarda os jogos pelo nome em inglês. Quando o primeiro filme (ou, sem filme,
 * a primeira série) tem um título original diferente do termo, busca os jogos por ele.
 * É um bônus: se falhar, ficam os jogos achados pelo termo.
 */
async function buscarJogosPeloOriginal(
  termo: string,
  filmes: Promise<ResultadoDaBusca[]>,
  series: Promise<ResultadoDaBusca[]>,
  buscarJogos: FonteDaBusca,
): Promise<ResultadoDaBusca[]> {
  try {
    const [filmesAchados, seriesAchadas] = await Promise.all([filmes.catch(() => []), series.catch(() => [])]);
    const titulos = [filmesAchados[0]?.tituloOriginal, seriesAchadas[0]?.tituloOriginal].filter(
      (titulo): titulo is string => Boolean(titulo),
    );
    const original = tituloOriginalParaJogos(termo, titulos);
    return original ? await buscarJogos(original) : [];
  } catch {
    return [];
  }
}

/** Os jogos do termo primeiro, depois os do título original, sem repetir e até o limite. */
function juntarJogos(peloTermo: ResultadoDaBusca[], peloOriginal: ResultadoDaBusca[]): ResultadoDaBusca[] {
  const jaVistos = new Set(peloTermo.map((jogo) => jogo.id));
  return [...peloTermo, ...peloOriginal.filter((jogo) => !jaVistos.has(jogo.id))].slice(0, POR_FONTE);
}
