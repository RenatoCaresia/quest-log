/** O que a pessoa escreve para excluir a conta (QL-12). */
export const PALAVRA_DA_EXCLUSAO = "EXCLUIR";

/** Se o que a pessoa escreveu confirma a exclusão da conta. */
export function confirmouAExclusao(texto: string): boolean {
  return texto.trim().toUpperCase() === PALAVRA_DA_EXCLUSAO;
}
