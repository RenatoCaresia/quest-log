// O que as Server Actions do progresso decidem antes de gravar (QL-10), sem o banco nem as
// fontes: quando buscar os números na fonte e se eles cabem no progresso que o item já tem.
import { totalValido } from "@/domain/progresso/livro";
import type { ProgressoDoItem } from "@/domain/progresso/progresso";
import type { EpisodiosPorTemporada } from "@/domain/progresso/serie";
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

/** Os episódios da série: os que o item já tem ou, se faltavam, os que vieram da fonte. */
export function episodiosDaSerie(progresso: ProgressoDoItem | null, numeros: NumerosDoProgresso | null): EpisodiosPorTemporada {
  if (progresso?.midia !== "serie") return [];
  if (progresso.episodios.length > 0) return progresso.episodios;
  return numeros !== null && "episodios_por_temporada" in numeros ? numeros.episodios_por_temporada : [];
}
