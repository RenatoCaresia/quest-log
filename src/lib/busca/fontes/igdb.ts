// Adaptador do IGDB (jogos) para o formato único da busca.
import type { FonteDaBusca } from "../buscar";
import { notaDoPublico } from "../nota";
import { POR_FONTE, type ResultadoDaBusca } from "../resultado";
import { pedirJson, TEMPO_LIMITE } from "./pedir";

export type JogoDoIgdb = {
  id: number;
  name: string;
  first_release_date?: number;
  cover?: { image_id: string };
  total_rating?: number;
  total_rating_count?: number;
  involved_companies?: { company: { name: string }; developer: boolean }[];
};

const API = "https://api.igdb.com/v4/games";
const CAPA = "https://images.igdb.com/igdb/image/upload/t_cover_big";

/** Converte a resposta de /v4/games para o formato único da busca. */
export function converterJogosDoIgdb(jogos: JogoDoIgdb[]): ResultadoDaBusca[] {
  return jogos.slice(0, POR_FONTE).map((jogo) => ({
    id: `igdb-${jogo.id}`,
    midia: "jogo",
    titulo: jogo.name,
    tituloOriginal: null,
    // O IGDB manda a data em segundos desde 1970, e não em milissegundos.
    ano: jogo.first_release_date ? new Date(jogo.first_release_date * 1000).getUTCFullYear() : null,
    autoria: jogo.involved_companies?.find((envolvida) => envolvida.developer)?.company.name ?? null,
    capa: jogo.cover ? `${CAPA}/${jogo.cover.image_id}.jpg` : null,
    nota: notaDoPublico(jogo.total_rating, jogo.total_rating_count, 100),
  }));
}

/** O IGDB entra com o login de app da Twitch. As chaves ficam só no servidor. */
export type ChavesDaTwitch = { clientId: string; clientSecret: string };

/** A busca de jogos do IGDB, pronta para o orquestrador. */
export function fonteDeJogosDoIgdb(_chaves: ChavesDaTwitch, _tempoLimite = TEMPO_LIMITE): FonteDaBusca {
  return async () => converterJogosDoIgdb(await pedirJson(API, { method: "POST" }));
}
