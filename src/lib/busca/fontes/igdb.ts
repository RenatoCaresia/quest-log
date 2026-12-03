// Adaptador do IGDB (jogos) para o formato único da busca.
import { notaDoPublico } from "../nota";
import { POR_FONTE, type ResultadoDaBusca } from "../resultado";

export type JogoDoIgdb = {
  id: number;
  name: string;
  first_release_date?: number;
  cover?: { image_id: string };
  total_rating?: number;
  total_rating_count?: number;
  involved_companies?: { company: { name: string }; developer: boolean }[];
};

/** Converte a resposta de /v4/games para o formato único da busca. */
export function converterJogosDoIgdb(_jogos: JogoDoIgdb[]): ResultadoDaBusca[] {
  return [];
}
