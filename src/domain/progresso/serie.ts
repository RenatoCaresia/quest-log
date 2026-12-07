// O progresso de uma série (QL-10, docs/features/ql-10-progresso.feature): a temporada e o
// episódio em que a pessoa está. Os episódios de cada temporada vêm do TMDB, sem os
// especiais (a temporada 0). O banco confere as mesmas regras (supabase/migrations/20261207190000_progresso.sql).

/** Onde a pessoa está na série: "T2 · E5". As temporadas e os episódios começam em 1. */
export type Episodio = { temporada: number; episodio: number };

/**
 * Quantos episódios cada temporada tem, da primeira à última: [10, 8] é uma série com a
 * temporada 1 de 10 episódios e a temporada 2 de 8.
 */
export type EpisodiosPorTemporada = readonly number[];

/** Até quantas temporadas e quantos episódios por temporada a série tem (decidido em 07/12/2026). */
export const TEMPORADAS_NO_MAXIMO = 200;
export const EPISODIOS_NO_MAXIMO = 10_000;

/** Os números do TMDB valem: de 1 a 200 temporadas, cada uma de 1 a 10.000 episódios. */
export function episodiosValidos(episodios: EpisodiosPorTemporada): boolean {
  return (
    episodios.length >= 1 &&
    episodios.length <= TEMPORADAS_NO_MAXIMO &&
    episodios.every((quantos) => Number.isInteger(quantos) && quantos >= 1 && quantos <= EPISODIOS_NO_MAXIMO)
  );
}

/** O episódio existe na série: a temporada vai de 1 à última, e o episódio, de 1 ao último dela. */
export function episodioValido({ temporada, episodio }: Episodio, episodios: EpisodiosPorTemporada): boolean {
  // Uma temporada que a série não tem (a 0, a 3 numa série de 2, a 1,5) não tem episódios.
  const quantos: number | undefined = episodios[temporada - 1];
  return Number.isInteger(episodio) && episodio >= 1 && episodio <= (quantos ?? 0);
}

/**
 * O episódio seguinte: sem progresso, o primeiro da série; depois do último de uma temporada,
 * o primeiro da próxima. null depois do último episódio da série, que só sugere concluir.
 */
export function maisUmEpisodio(onde: Episodio | null, episodios: EpisodiosPorTemporada): Episodio | null {
  if (onde === null) return { temporada: 1, episodio: 1 };
  const { temporada, episodio } = onde;
  if (episodio < episodios[temporada - 1]) return { temporada, episodio: episodio + 1 };
  if (temporada < episodios.length) return { temporada: temporada + 1, episodio: 1 };
  return null;
}

/** Quantos episódios a pessoa já viu: os das temporadas anteriores e os da atual, até onde está. */
export function episodiosVistos(onde: Episodio | null, episodios: EpisodiosPorTemporada): number {
  if (onde === null) return 0;
  return totalDeEpisodios(episodios.slice(0, onde.temporada - 1)) + onde.episodio;
}

/** Quantos episódios as temporadas têm, somadas. */
export function totalDeEpisodios(episodios: EpisodiosPorTemporada): number {
  return episodios.reduce((soma, quantos) => soma + quantos, 0);
}
