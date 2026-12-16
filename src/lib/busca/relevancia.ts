// Regra "filmes, séries e livros têm a ver com o que busquei", em docs/features/ql-02-busca.feature.
import { semAcento } from "./texto";

/** As palavras de um texto, sem acento e sem pontuação. Um título em chinês não tem nenhuma. */
export function palavras(texto: string): string[] {
  return semAcento(texto).split(/[^a-z0-9]+/).filter(Boolean);
}

/**
 * Se o resultado tem a ver com o termo: pelo menos uma palavra buscada, de 2 letras ou mais,
 * está em algum dos textos do resultado (título, título original, título de uma edição ou autor).
 * Não precisa ser cada palavra: a Open Library guarda o livro do Guimarães Rosa como "Grande
 * sertão", e a busca "grande sertão veredas" precisa achá-lo.
 */
export function temAVer(termo: string, textos: readonly (string | null | undefined)[]): boolean {
  const buscadas = palavras(termo).filter((palavra) => palavra.length >= 2);
  // Sem nenhuma palavra para conferir ("a 2"), fica o que a fonte achou.
  if (buscadas.length === 0) return true;
  const onde = textos.flatMap((texto) => palavras(texto ?? "")).join(" ");
  return buscadas.some((palavra) => onde.includes(palavra));
}
