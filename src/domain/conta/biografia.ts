/** A maior biografia que cabe no cartão (QL-13). */
export const TAMANHO_MAXIMO_DA_BIOGRAFIA = 120;

/**
 * Numa linha corrida: no cartão, uma quebra de linha abriria um buraco. Os espaços em volta já levam as
 * outras quebras do mesmo trecho, e tudo vira um espaço só.
 */
const corrida = (texto: string) => texto.replace(/\s*[\r\n]\s*/g, " ");

/** O que o campo mostra enquanto a pessoa escreve, que para em 120 caracteres, e quantos ainda cabem. */
export function biografiaDigitada(texto: string): { texto: string; sobram: number } {
  const caracteres = [...corrida(texto)].slice(0, TAMANHO_MAXIMO_DA_BIOGRAFIA);
  return { texto: caracteres.join(""), sobram: TAMANHO_MAXIMO_DA_BIOGRAFIA - caracteres.length };
}

/**
 * A biografia como ela fica guardada, sem os espaços das pontas, com null para ficar sem nenhuma. "longa"
 * quando não cabe. Conta os caracteres como o banco: um emoji vale um.
 */
export function biografiaParaGuardar(texto: string): { biografia: string | null } | "longa" {
  const biografia = corrida(texto).trim();
  if ([...biografia].length > TAMANHO_MAXIMO_DA_BIOGRAFIA) return "longa";
  return { biografia: biografia || null };
}
