// Busca nas fontes os números do progresso de um item (QL-10), quando a pessoa começa: o total
// de páginas de um livro, na Open Library, e os episódios de cada temporada de uma série, no
// TMDB. Só roda no servidor: as chaves não têm o prefixo NEXT_PUBLIC_.
import type { EpisodiosPorTemporada } from "@/domain/progresso/serie";
import { pedirJson, TEMPO_LIMITE } from "@/lib/busca/fontes/pedir";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { episodiosDoTmdb, paginasDaOpenLibrary, type PaginasDaOpenLibrary, type SerieDetalhadaDoTmdb } from "./fontes";

/**
 * As variáveis que a busca dos números lê. Os endereços só mudam no ponta a ponta, que aponta
 * as fontes para um servidor falso com as respostas gravadas (e2e/apoio/fontes-falsas.mjs).
 */
export type AmbienteDosNumeros = Partial<
  Record<"TMDB_READ_ACCESS_TOKEN" | "OPEN_LIBRARY_CONTACT_EMAIL" | "TMDB_API_URL" | "OPEN_LIBRARY_URL", string>
>;

/** Os números que vão para o banco, com os nomes das colunas. */
export type NumerosDoProgresso = { total_de_paginas: number } | { episodios_por_temporada: EpisodiosPorTemporada };

const TMDB = "https://api.themoviedb.org/3";
const OPEN_LIBRARY = "https://openlibrary.org";

/** O id de uma série e de um livro, no mesmo formato que o banco aceita. */
const ID_COM_NUMEROS: Partial<Record<Midia, RegExp>> = { serie: /^tmdb-serie-[0-9]+$/, livro: /^ol-OL[0-9]+W$/ };

/**
 * Os números do item na fonte, ou null: filme e jogo não têm progresso, e uma fonte fora do ar,
 * sem a chave ou sem o número deixa o item sem eles. Aí a pessoa informa o total do livro, e a
 * série busca de novo no próximo registro.
 */
export async function numerosDaFonte(
  item: Pick<ResultadoDaBusca, "id" | "midia">,
  ambiente: AmbienteDosNumeros,
  tempoLimite = TEMPO_LIMITE,
): Promise<NumerosDoProgresso | null> {
  // Ao adicionar já começado, o id vem da tela, e não do banco, que confere o formato.
  if (!ID_COM_NUMEROS[item.midia]?.test(item.id)) return null;
  try {
    if (item.midia === "serie") {
      const episodios = await episodiosNoTmdb(item.id, ambiente, tempoLimite);
      return episodios ? { episodios_por_temporada: episodios } : null;
    }
    if (item.midia === "livro") {
      const paginas = await paginasNaOpenLibrary(item.id, ambiente, tempoLimite);
      return paginas ? { total_de_paginas: paginas } : null;
    }
    return null;
  } catch (erro) {
    // Só o motivo (host e status, ou a variável que falta): nem o item nem chave nenhuma.
    console.error("[Progresso] não deu para buscar os números", {
      mensagem: erro instanceof Error ? erro.message : String(erro),
    });
    return null;
  }
}

async function episodiosNoTmdb(id: string, ambiente: AmbienteDosNumeros, tempoLimite: number) {
  const token = ambiente.TMDB_READ_ACCESS_TOKEN;
  if (!token) throw new Error("Falta TMDB_READ_ACCESS_TOKEN. Veja o .env.example.");
  // "tmdb-serie-90228" é a série 90228 do TMDB.
  const serie = id.replace("tmdb-serie-", "");
  const resposta = await pedirJson<SerieDetalhadaDoTmdb>(
    `${ambiente.TMDB_API_URL ?? TMDB}/tv/${serie}?language=pt-BR`,
    { headers: { Authorization: `Bearer ${token}`, accept: "application/json" } },
    tempoLimite,
  );
  return episodiosDoTmdb(resposta);
}

async function paginasNaOpenLibrary(id: string, ambiente: AmbienteDosNumeros, tempoLimite: number) {
  const email = ambiente.OPEN_LIBRARY_CONTACT_EMAIL;
  if (!email) throw new Error("Falta OPEN_LIBRARY_CONTACT_EMAIL. Veja o .env.example.");
  // "ol-OL893414W" é a obra OL893414W da Open Library.
  const obra = id.replace("ol-", "");
  const parametros = new URLSearchParams({ q: `key:/works/${obra}`, fields: "key,number_of_pages_median", limit: "1" });
  const resposta = await pedirJson<PaginasDaOpenLibrary>(
    `${ambiente.OPEN_LIBRARY_URL ?? OPEN_LIBRARY}/search.json?${parametros}`,
    { headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" } },
    tempoLimite,
  );
  return paginasDaOpenLibrary(resposta);
}
