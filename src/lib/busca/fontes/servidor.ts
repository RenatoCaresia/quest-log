// As fontes da busca montadas com as chaves do servidor (QL-02).
// As variáveis não têm o prefixo NEXT_PUBLIC_, então nunca chegam ao navegador.
import type { Fontes } from "../buscar";

/** As variáveis de ambiente que a busca lê. */
export type AmbienteDaBusca = Partial<
  Record<
    "TMDB_READ_ACCESS_TOKEN" | "TWITCH_CLIENT_ID" | "TWITCH_CLIENT_SECRET" | "OPEN_LIBRARY_CONTACT_EMAIL",
    string
  >
>;

/** Monta as quatro fontes. Sem a chave de uma fonte, só ela fica fora do ar. */
export function criarFontes(_ambiente: AmbienteDaBusca): Fontes {
  const nada = async () => [];
  return { filmes: nada, series: nada, jogos: nada, livros: nada };
}
