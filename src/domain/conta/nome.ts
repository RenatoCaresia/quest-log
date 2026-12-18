/** O maior nome que cabe na conta (QL-12). */
export const TAMANHO_MAXIMO_DO_NOME = 40;

/**
 * O nome como ele fica guardado, sem os espaços das pontas, ou null para ficar sem nome. "longo" quando
 * não cabe. Conta os caracteres como o banco: um emoji vale um, e não dois.
 */
export function nomeParaGuardar(texto: string): { nome: string | null } | "longo" {
  const nome = texto.trim();
  if ([...nome].length > TAMANHO_MAXIMO_DO_NOME) return "longo";
  return { nome: nome || null };
}

/** A letra que representa a pessoa: a do nome ou, sem ele, a do e-mail. */
export function inicialDaConta({ nome, email }: { nome: string | null; email: string }): string {
  const [primeira = "?"] = nome ?? email;
  return primeira.toUpperCase();
}
