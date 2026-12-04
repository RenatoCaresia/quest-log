// Regra "filmes, séries e livros têm a ver com o que busquei", em docs/features/ql-02-busca.feature.
import { semAcento } from "./texto";

/**
 * Se o resultado tem a ver com o termo: cada palavra buscada, de 2 letras ou mais, está em
 * algum dos textos do resultado (título, título original, título de uma edição ou autor).
 */
export function temAVer(termo: string, textos: readonly (string | null | undefined)[]): boolean {
  const onde = textos.map((texto) => semAcento(texto ?? "")).join(" ");
  return onde.includes(semAcento(termo));
}
