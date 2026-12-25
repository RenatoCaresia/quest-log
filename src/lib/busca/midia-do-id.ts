import type { Midia } from "./resultado";

export function midiaDe(id: string): Midia | null {
  if (id.length > 160) return null;
  if (/^tmdb-filme-\d+$/.test(id)) return "filme";
  if (/^tmdb-serie-\d+$/.test(id)) return "serie";
  if (/^igdb-\d+$/.test(id)) return "jogo";
  if (/^(ol-OL\d+W|gb-[\w-]+)$/.test(id)) return "livro";
  return null;
}
