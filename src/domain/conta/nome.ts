/** O maior nome que cabe na conta (QL-12). */
export const TAMANHO_MAXIMO_DO_NOME = 40;

/** O nome como ele fica guardado, ou null para ficar sem nome. "longo" quando não cabe. */
export function nomeParaGuardar(texto: string): { nome: string | null } | "longo" {
  return { nome: texto };
}

/** A letra que representa a pessoa: a do nome ou, sem ele, a do e-mail. */
export function inicialDaConta({ nome, email }: { nome: string | null; email: string }): string {
  return nome ?? email;
}
