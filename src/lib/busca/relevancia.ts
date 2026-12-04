// Regra "filmes, séries e livros têm a ver com o que busquei", em docs/features/ql-02-busca.feature.
import { semAcento } from "./texto";

/** As palavras de um texto, sem acento e sem pontuação. */
function palavras(texto: string): string[] {
  return semAcento(texto).split(/[^a-z0-9]+/).filter(Boolean);
}

/**
 * Se o resultado tem a ver com o termo: cada palavra buscada, de 2 letras ou mais, está em
 * algum dos textos do resultado (título, título original, título de uma edição ou autor).
 */
export function temAVer(termo: string, textos: readonly (string | null | undefined)[]): boolean {
  const onde = textos.flatMap((texto) => palavras(texto ?? "")).join(" ");
  return palavras(termo)
    .filter((palavra) => palavra.length >= 2)
    .every((palavra) => onde.includes(palavra));
}
