/** O que a pessoa escreve para excluir a conta (QL-12). */
export const PALAVRA_DA_EXCLUSAO = "EXCLUIR";

/** Se o que a pessoa escreveu confirma a exclusão da conta. */
export function confirmouAExclusao(texto: string): boolean {
  return texto.trim().toUpperCase() === PALAVRA_DA_EXCLUSAO;
}

/** O que a conta tem agora. null quando o banco não respondeu: o aviso continua inteiro, sem o número. */
export type OQueAContaTem = { titulos: number | null; xp: number | null; conquistas: number | null };

/** O que some para sempre com a conta, uma linha para cada coisa, com as palavras da tela. */
export function oQueSePerde(conta: OQueAContaTem): string[] {
  return conta.titulos === null ? [] : [String(conta.xp)];
}
