/** O pedaço da resposta do supabase.auth.updateUser({ password }) que importa. */
export type RespostaDaSenhaNova = {
  error: { code?: string } | null;
};

export type ResultadoDaSenhaNova = "salva" | "igual-a-atual" | "erro";

export function resultadoDaSenhaNova(resposta: RespostaDaSenhaNova): ResultadoDaSenhaNova {
  if (resposta.error) return "igual-a-atual";
  return "salva";
}
