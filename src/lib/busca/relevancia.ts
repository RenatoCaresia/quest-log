// Regra "filmes, séries e livros têm a ver com o que busquei", em docs/features/ql-02-busca.feature.

/**
 * Se o resultado tem a ver com o termo: cada palavra buscada, de 2 letras ou mais, está em
 * algum dos textos do resultado (título, título original, título de uma edição ou autor).
 */
export function temAVer(_termo: string, _textos: readonly (string | null | undefined)[]): boolean {
  return false;
}
