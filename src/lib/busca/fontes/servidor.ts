// As fontes da busca montadas com as chaves do servidor (QL-02).
// As variáveis não têm o prefixo NEXT_PUBLIC_, então nunca chegam ao navegador.
import type { FonteDaBusca, Fontes } from "../buscar";
import type { FontesDoEmAlta } from "../emAlta";
import { emAltaDeJogosDoIgdb, fonteDeJogosDoIgdb } from "./igdb";
import { emAltaDeLivrosDaOpenLibrary } from "./openlibrary";
import { fonteDeLivros } from "./google-books";
import { emAltaDeFilmesDoTmdb, emAltaDeSeriesDoTmdb, fonteDeFilmesDoTmdb, fonteDeSeriesDoTmdb } from "./tmdb";

/** As variáveis de ambiente que a busca lê. */
export type AmbienteDaBusca = Partial<
  Record<
    | "TMDB_READ_ACCESS_TOKEN"
    | "TWITCH_CLIENT_ID"
    | "TWITCH_CLIENT_SECRET"
    | "OPEN_LIBRARY_CONTACT_EMAIL"
    | "GOOGLE_BOOKS_API_KEY"
    // Só no ponta a ponta: os endereços das fontes falsas (playwright.config.ts).
    | "TMDB_API_URL"
    | "IGDB_API_URL"
    | "TWITCH_TOKEN_URL"
    | "OPEN_LIBRARY_URL",
    string
  >
>;

/** Uma fonte (da busca ou do "Em alta") que sempre falha, dizendo qual variável falta no ambiente. */
function semChave(...variaveis: string[]): () => Promise<never> {
  return async () => {
    throw new Error(`Falta ${variaveis.join(" e ")}. Veja o .env.example.`);
  };
}

/** Monta as quatro fontes. Sem a chave de uma fonte, só ela fica fora do ar. */
export function criarFontes(ambiente: AmbienteDaBusca): Fontes {
  const { TMDB_READ_ACCESS_TOKEN, TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, OPEN_LIBRARY_CONTACT_EMAIL } = ambiente;
  const faltaNaTwitch = oQueFaltaNaTwitch(ambiente);
  return {
    filmes: TMDB_READ_ACCESS_TOKEN ? fonteDeFilmesDoTmdb(TMDB_READ_ACCESS_TOKEN) : semChave("TMDB_READ_ACCESS_TOKEN"),
    series: TMDB_READ_ACCESS_TOKEN ? fonteDeSeriesDoTmdb(TMDB_READ_ACCESS_TOKEN) : semChave("TMDB_READ_ACCESS_TOKEN"),
    jogos:
      TWITCH_CLIENT_ID && TWITCH_CLIENT_SECRET
        ? fonteDeJogosDoIgdb({ clientId: TWITCH_CLIENT_ID, clientSecret: TWITCH_CLIENT_SECRET })
        : semChave(...faltaNaTwitch),
    livros: fonteDeLivros(OPEN_LIBRARY_CONTACT_EMAIL, ambiente.GOOGLE_BOOKS_API_KEY),
  };
}

/** Monta as quatro fontes do "Em alta" (QL-11). Sem a chave de uma fonte, só a fileira dela fica fora do ar. */
export function criarFontesDoEmAlta(ambiente: AmbienteDaBusca): FontesDoEmAlta {
  const { TMDB_READ_ACCESS_TOKEN, TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET, OPEN_LIBRARY_CONTACT_EMAIL } = ambiente;
  const { TMDB_API_URL, IGDB_API_URL, TWITCH_TOKEN_URL, OPEN_LIBRARY_URL } = ambiente;
  return {
    filmes: TMDB_READ_ACCESS_TOKEN
      ? emAltaDeFilmesDoTmdb(TMDB_READ_ACCESS_TOKEN, undefined, TMDB_API_URL)
      : semChave("TMDB_READ_ACCESS_TOKEN"),
    series: TMDB_READ_ACCESS_TOKEN
      ? emAltaDeSeriesDoTmdb(TMDB_READ_ACCESS_TOKEN, undefined, TMDB_API_URL)
      : semChave("TMDB_READ_ACCESS_TOKEN"),
    jogos:
      TWITCH_CLIENT_ID && TWITCH_CLIENT_SECRET
        ? emAltaDeJogosDoIgdb({ clientId: TWITCH_CLIENT_ID, clientSecret: TWITCH_CLIENT_SECRET }, undefined, {
            jogos: IGDB_API_URL,
            token: TWITCH_TOKEN_URL,
          })
        : semChave(...oQueFaltaNaTwitch(ambiente)),
    livros: OPEN_LIBRARY_CONTACT_EMAIL
      ? emAltaDeLivrosDaOpenLibrary(OPEN_LIBRARY_CONTACT_EMAIL, undefined, OPEN_LIBRARY_URL)
      : semChave("OPEN_LIBRARY_CONTACT_EMAIL"),
  };
}

/** As chaves da Twitch que faltam no ambiente, para o recado no log. */
function oQueFaltaNaTwitch({ TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET }: AmbienteDaBusca): string[] {
  return Object.entries({ TWITCH_CLIENT_ID, TWITCH_CLIENT_SECRET })
    .filter(([, valor]) => !valor)
    .map(([nome]) => nome);
}

/** Registra no log do servidor por que uma fonte falhou; a tela só mostra "fora do ar". */
export function registrarFalhas(fontes: Fontes): Fontes {
  const comRegistro =
    (nome: keyof Fontes): FonteDaBusca =>
    async (termo) => {
      try {
        return await fontes[nome](termo);
      } catch (erro) {
        // Só o motivo (host e status, ou a variável que falta): nem o termo nem chave nenhuma.
        console.error(`[Busca] ${nome} fora do ar`, { mensagem: erro instanceof Error ? erro.message : String(erro) });
        throw erro;
      }
    };
  return {
    filmes: comRegistro("filmes"),
    series: comRegistro("series"),
    jogos: comRegistro("jogos"),
    livros: comRegistro("livros"),
  };
}

let fontesDoServidor: Fontes | null = null;

/** As fontes de verdade, montadas uma vez por servidor: assim o token da Twitch fica guardado entre as buscas. */
export function fontesDaBusca(): Fontes {
  fontesDoServidor ??= registrarFalhas(
    criarFontes({
      TMDB_READ_ACCESS_TOKEN: process.env.TMDB_READ_ACCESS_TOKEN,
      TWITCH_CLIENT_ID: process.env.TWITCH_CLIENT_ID,
      TWITCH_CLIENT_SECRET: process.env.TWITCH_CLIENT_SECRET,
      OPEN_LIBRARY_CONTACT_EMAIL: process.env.OPEN_LIBRARY_CONTACT_EMAIL,
      GOOGLE_BOOKS_API_KEY: process.env.GOOGLE_BOOKS_API_KEY,
    }),
  );
  return fontesDoServidor;
}
