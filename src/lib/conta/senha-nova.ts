/** O pedaço da resposta do supabase.auth.updateUser({ password }) que importa. */
export type RespostaDaSenhaNova = {
  error: { code?: string } | null;
};

export type ResultadoDaSenhaNova = "salva" | "igual-a-atual" | "erro";

export function resultadoDaSenhaNova(_resposta: RespostaDaSenhaNova): ResultadoDaSenhaNova {
  return "salva";
}
