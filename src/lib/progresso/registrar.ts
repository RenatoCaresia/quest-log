// O que as Server Actions do progresso decidem antes de gravar (QL-10), sem o banco nem as
// fontes: quando buscar os números na fonte e se eles cabem no progresso que o item já tem.
import { paginaValida, totalValido } from "@/domain/progresso/livro";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import { EPISODIOS_NO_MAXIMO, TEMPORADAS_NO_MAXIMO, episodioValido, type EpisodiosPorTemporada } from "@/domain/progresso/serie";
import type { Midia } from "@/lib/busca/resultado";
import type { NumerosDoProgresso } from "./numeros";

/** O livro ainda sem o total, ou a série ainda sem os episódios: vale buscar na fonte. */
export function faltamOsNumeros(progresso: ProgressoDoItem | null): boolean {
  if (progresso === null) return false;
  if (progresso.midia === "livro") return progresso.totalDePaginas === null;
  return progresso.episodios.length === 0;
}

/**
 * Os números da fonte que podem ir para o banco junto com a mudança. O total que a fonte traz
 * não pode ficar menor que a página em que a pessoa já está (a edição dela é outra): aí ele
 * fica de fora, e a pessoa informa o dela.
 */
export function numerosQueCabem(progresso: ProgressoDoItem | null, numeros: NumerosDoProgresso | null): NumerosDoProgresso | null {
  if (progresso === null || numeros === null) return null;
  if ("total_de_paginas" in numeros) {
    const pagina = progresso.midia === "livro" ? progresso.pagina : null;
    return totalValido(numeros.total_de_paginas, pagina) ? numeros : null;
  }
  return numeros;
}

/** O progresso de um título que entra no backlog já começado: nada ainda. null no filme e no jogo. */
export function progressoDeQuemComeca(midia: Midia): ProgressoDoItem | null {
  if (midia === "livro") return { midia, pagina: null, totalDePaginas: null };
  if (midia === "serie") return { midia, onde: null, episodios: [] };
  return null;
}

/** Os episódios da série: os que o item já tem ou, se faltavam, os que vieram da fonte. */
export function episodiosDaSerie(progresso: ProgressoDoItem | null, numeros: NumerosDoProgresso | null): EpisodiosPorTemporada {
  if (progresso?.midia !== "serie") return [];
  if (progresso.episodios.length > 0) return progresso.episodios;
  return numeros !== null && "episodios_por_temporada" in numeros ? numeros.episodios_por_temporada : [];
}

/** O que o Desfazer grava: a página e o total do livro, ou o episódio da série. null apaga. */
export type CamposParaVoltar =
  | { pagina: number | null; total_de_paginas: number | null }
  | { temporada: number | null; episodio: number | null };

/**
 * O Desfazer da ficha (decidido em 08/12/2026): os campos que voltam o item ao progresso de
 * antes do último registro, ou null se esse progresso não vale para o item. Voltar desconta do
 * ano, como corrigir para trás; o banco confere de novo.
 */
export function camposParaVoltar(atual: ProgressoDoItem | null, antes: ProgressoDoItem): CamposParaVoltar | null {
  if (atual === null || atual.midia !== antes.midia) return null;
  if (antes.midia === "livro") {
    const { pagina, totalDePaginas } = antes;
    if (totalDePaginas !== null && !totalValido(totalDePaginas, pagina)) return null;
    if (pagina !== null && !paginaValida(pagina, totalDePaginas)) return null;
    return { pagina, total_de_paginas: totalDePaginas };
  }
  const { onde } = antes;
  if (onde === null) return { temporada: null, episodio: null };
  if (typeof onde !== "object") return null;
  // Sem os episódios do TMDB, vale qualquer temporada e episódio dentro dos máximos.
  const episodios = atual.midia === "serie" && atual.episodios.length > 0 ? atual.episodios : semOsEpisodios(onde.temporada);
  return episodioValido(onde, episodios) ? { temporada: onde.temporada, episodio: onde.episodio } : null;
}

/** Uma série de mentira com o máximo de episódios até a temporada pedida, para conferir os limites. */
function semOsEpisodios(temporada: number): EpisodiosPorTemporada {
  if (!Number.isInteger(temporada) || temporada < 1 || temporada > TEMPORADAS_NO_MAXIMO) return [];
  return Array.from({ length: temporada }, () => EPISODIOS_NO_MAXIMO);
}
