// A nota do público na ficha (docs/features/ql-04-concluir-e-avaliar.feature): buscada na fonte
// quando a ficha abre, e não guardada no backlog, porque ela muda com o tempo (decisão da QL-03).
// Só roda no servidor: as chaves não têm o prefixo NEXT_PUBLIC_.
import { guardarTokenDaTwitch } from "@/lib/busca/fontes/igdb";
import { pedirJson, RespostaComErro, TEMPO_LIMITE } from "@/lib/busca/fontes/pedir";
import { notaDoPublico } from "@/lib/busca/nota";
import type { Midia, ResultadoDaBusca } from "@/lib/busca/resultado";
import { notaNaCapa } from "@/lib/busca/tela";

/**
 * As variáveis que a nota do público lê. Os endereços só mudam no ponta a ponta, que aponta as
 * fontes para um servidor falso com as respostas gravadas (e2e/apoio/fontes-falsas.mjs).
 */
export type AmbienteDaNota = Partial<
  Record<
    | "TMDB_READ_ACCESS_TOKEN"
    | "TWITCH_CLIENT_ID"
    | "TWITCH_CLIENT_SECRET"
    | "OPEN_LIBRARY_CONTACT_EMAIL"
    | "TMDB_API_URL"
    | "IGDB_API_URL"
    | "TWITCH_TOKEN_URL"
    | "OPEN_LIBRARY_URL",
    string
  >
>;

/** Os detalhes de um filme (/movie/{id}) ou de uma série (/tv/{id}) no TMDB, só com a nota. */
export type NotaDoTmdb = { vote_average?: number; vote_count?: number };

/** Um jogo do IGDB pelo id, só com a nota. */
export type NotaDoIgdb = { total_rating?: number; total_rating_count?: number }[];

/** A busca da Open Library por uma obra, só com a nota. */
export type NotaDaOpenLibrary = { docs: { ratings_average?: number | null; ratings_count?: number | null }[] };

/** A nota do TMDB (de 0 a 10) em estrelas, ou null com menos de 5 avaliações. */
export function notaDoTmdb(resposta: NotaDoTmdb): number | null {
  return notaDoPublico(resposta.vote_average, resposta.vote_count, 10);
}

/** A nota do IGDB (de 0 a 100) em estrelas, ou null com menos de 5 avaliações. */
export function notaDoIgdb(resposta: NotaDoIgdb): number | null {
  const jogo = resposta[0];
  return notaDoPublico(jogo?.total_rating, jogo?.total_rating_count, 100);
}

/** A nota da Open Library (de 0 a 5) em estrelas, ou null com menos de 5 avaliações. */
export function notaDaOpenLibrary(resposta: NotaDaOpenLibrary): number | null {
  const livro = resposta.docs[0];
  return notaDoPublico(livro?.ratings_average, livro?.ratings_count, 5);
}

/** De onde vem a nota de cada mídia, com a preposição, como a ficha mostra: "4,1 no TMDB". */
export const FONTE_DA_NOTA: Record<Midia, string> = { filme: "no TMDB", serie: "no TMDB", jogo: "no IGDB", livro: "na Open Library" };

/** A nota que a ficha mostra: as estrelas, null com menos de 5 avaliações, ou a fonte fora do ar. */
export type NotaDoPublicoNaFicha = number | null | "indisponivel";

/** "4,1", "sem nota" ou "indisponível agora". */
export function textoDaNotaDoPublico(nota: NotaDoPublicoNaFicha): string {
  if (nota === "indisponivel") return "indisponível agora";
  return notaNaCapa(nota);
}

const TMDB = "https://api.themoviedb.org/3";
const IGDB = "https://api.igdb.com/v4/games";
const TWITCH = "https://id.twitch.tv/oauth2/token";
const OPEN_LIBRARY = "https://openlibrary.org";

/**
 * A nota do público do item na fonte, de 0 a 5 estrelas, ou null com menos de 5 avaliações
 * ("sem nota"). Uma fonte fora do ar ou sem a chave lança o erro: a ficha mostra "indisponível
 * agora", e o cache não guarda a falha.
 */
export async function notaDoPublicoNaFonte(
  item: Pick<ResultadoDaBusca, "id" | "midia">,
  ambiente: AmbienteDaNota,
  tempoLimite = TEMPO_LIMITE,
): Promise<number | null> {
  switch (item.midia) {
    case "filme":
      // "tmdb-filme-603" é o filme 603 do TMDB.
      return notaDoTmdb(await noTmdb(`movie/${item.id.replace("tmdb-filme-", "")}`, ambiente, tempoLimite));
    case "serie":
      return notaDoTmdb(await noTmdb(`tv/${item.id.replace("tmdb-serie-", "")}`, ambiente, tempoLimite));
    case "jogo":
      return notaDoIgdb(await noIgdb(item.id, ambiente, tempoLimite));
    case "livro":
      if (!/^ol-OL[0-9]+W$/.test(item.id)) return null;
      return notaDaOpenLibrary(await naOpenLibrary(item.id, ambiente, tempoLimite));
  }
}

export function noTmdb<T extends NotaDoTmdb = NotaDoTmdb>(caminho: string, ambiente: AmbienteDaNota, tempoLimite: number) {
  const token = ambiente.TMDB_READ_ACCESS_TOKEN;
  if (!token) throw new Error("Falta TMDB_READ_ACCESS_TOKEN. Veja o .env.example.");
  return pedirJson<T>(
    `${ambiente.TMDB_API_URL ?? TMDB}/${caminho}`,
    { headers: { Authorization: `Bearer ${token}`, accept: "application/json" } },
    tempoLimite,
  );
}

/** O token da Twitch guardado entre as fichas, como na busca. Outra chave pede outro token. */
let twitch: { chave: string; token: ReturnType<typeof guardarTokenDaTwitch> } | null = null;

export async function noIgdb<T extends NotaDoIgdb = NotaDoIgdb>(id: string, ambiente: AmbienteDaNota, tempoLimite: number, detalhes = false) {
  const { TWITCH_CLIENT_ID: clientId, TWITCH_CLIENT_SECRET: clientSecret } = ambiente;
  if (!clientId || !clientSecret) throw new Error("Falta TWITCH_CLIENT_ID ou TWITCH_CLIENT_SECRET. Veja o .env.example.");
  // "igdb-113112" é o jogo 113112 do IGDB. O número vai dentro da consulta: só passa se for um número.
  const jogo = id.replace("igdb-", "");
  if (!/^\d+$/.test(jogo)) throw new Error("O id do jogo não é um número do IGDB.");

  const endereco = ambiente.TWITCH_TOKEN_URL ?? TWITCH;
  const chave = `${clientId}|${endereco}`;
  if (twitch?.chave !== chave) twitch = { chave, token: guardarTokenDaTwitch({ clientId, clientSecret }, tempoLimite, endereco) };
  const { token } = twitch;
  try {
    const campos = detalhes
      ? "total_rating,total_rating_count,name,cover.image_id,first_release_date,summary,genres.name,game_modes.name,platforms.name,videos.name,videos.video_id,involved_companies.company.name,involved_companies.publisher,involved_companies.developer"
      : "total_rating,total_rating_count";
    return await pedirJson<T>(
      ambiente.IGDB_API_URL ?? IGDB,
      {
        method: "POST",
        headers: { "Client-ID": clientId, Authorization: `Bearer ${await token.valido()}`, accept: "application/json" },
        body: `fields ${campos}; where id = ${jogo};`,
      },
      tempoLimite,
    );
  } catch (erro) {
    // 401: o token foi recusado antes de vencer. Esquecido, a próxima ficha pede outro.
    if (erro instanceof RespostaComErro && erro.status === 401) token.esquecer();
    throw erro;
  }
}

function naOpenLibrary(id: string, ambiente: AmbienteDaNota, tempoLimite: number) {
  const email = ambiente.OPEN_LIBRARY_CONTACT_EMAIL;
  if (!email) throw new Error("Falta OPEN_LIBRARY_CONTACT_EMAIL. Veja o .env.example.");
  // "ol-OL893414W" é a obra OL893414W da Open Library.
  const parametros = new URLSearchParams({
    q: `key:/works/${id.replace("ol-", "")}`,
    fields: "key,ratings_average,ratings_count",
    limit: "1",
  });
  return pedirJson<NotaDaOpenLibrary>(
    `${ambiente.OPEN_LIBRARY_URL ?? OPEN_LIBRARY}/search.json?${parametros}`,
    { headers: { "User-Agent": `QuestLog/0.1 (${email})`, accept: "application/json" } },
    tempoLimite,
  );
}
