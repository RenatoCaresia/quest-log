/** O texto sem acentos e em minúsculas, para comparar nomes escritos de jeitos diferentes. */
export function semAcento(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}
