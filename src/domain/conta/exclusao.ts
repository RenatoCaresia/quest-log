/** O que a pessoa escreve para excluir a conta (QL-12). */
export const PALAVRA_DA_EXCLUSAO = "EXCLUIR";

/** Se o que a pessoa escreveu confirma a exclusão da conta. */
export function confirmouAExclusao(texto: string): boolean {
  return texto.trim().toUpperCase() === PALAVRA_DA_EXCLUSAO;
}

/** O que a conta tem agora. null quando o banco não respondeu: o aviso continua inteiro, sem o número. */
export type OQueAContaTem = { titulos: number | null; xp: number | null; conquistas: number | null };

/** O que some para sempre com a conta, uma linha para cada coisa, com as palavras da tela. */
export function oQueSePerde({ titulos, xp, conquistas }: OQueAContaTem): string[] {
  const linhas: string[] = [];
  if (titulos !== 0) linhas.push(textoDosTitulos(titulos));
  linhas.push("as suas side quests e metas");
  // Quem não descobriu nenhuma, ou quando não dá para saber, não lê que elas existem (QL-06).
  if (conquistas) linhas.push("as suas conquistas");
  if (xp !== 0) linhas.push(`${xp === null ? "o seu XP" : `${xp.toLocaleString("pt-BR")} XP`} e o seu nível`);
  linhas.push("o seu e-mail e a sua senha");
  return linhas;
}

function textoDosTitulos(titulos: number | null): string {
  if (titulos === 1) return "1 título do seu backlog, com o status, a nota e o progresso";
  const quantos = titulos === null ? "os títulos" : `${titulos.toLocaleString("pt-BR")} títulos`;
  return `${quantos} do seu backlog, com o status, a nota e o progresso de cada um`;
}
