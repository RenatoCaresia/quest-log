/** O pedaço da resposta do supabase.auth.updateUser({ password }) que importa. */
export type RespostaDaSenhaNova = {
  error: { code?: string } | null;
};

export type ResultadoDaSenhaNova = "salva" | "igual-a-atual" | "erro";

/**
 * Traduz a resposta do Supabase ao salvar a senha nova no que a tela vai mostrar.
 * Sem sessão (link vencido ou página aberta sem passar pelo e-mail) cai em "erro".
 */
export function resultadoDaSenhaNova({ error }: RespostaDaSenhaNova): ResultadoDaSenhaNova {
  if (!error) return "salva";
  return error.code === "same_password" ? "igual-a-atual" : "erro";
}
