// O autor de um livro, como a Open Library informa (spike S0-08, aprendizado 3).

/** Os autores sem repetição, ignorando acentos e maiúsculas. Fica a primeira grafia. */
const semAcento = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function autoresSemRepeticao(autores: readonly string[] | undefined): string[] {
  const vistos = new Set<string>();
  return (autores ?? []).filter((autor) => {
    const chave = semAcento(autor);
    if (vistos.has(chave)) return false;
    vistos.add(chave);
    return true;
  });
}
